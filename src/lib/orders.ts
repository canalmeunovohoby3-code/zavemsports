import { randomBytes, randomInt } from "node:crypto";
import type { OrderStatus, PaymentMethod } from "@/config/site";
import { getDb, type Db } from "@/lib/db";
import { onlyDigits } from "@/lib/format";

export class OrderError extends Error {
  code: string;
  constructor(message: string, code = "ORDER_ERROR") {
    super(message);
    this.name = "OrderError";
    this.code = code;
  }
}

export type PlaceOrderInput = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerDocument: string;
  addressCep: string;
  addressStreet: string;
  addressNumber: string;
  addressComplement: string;
  addressNeighborhood: string;
  addressCity: string;
  addressState: string;
  notes: string;
  paymentMethod: PaymentMethod;
  shippingMethod: string;
  shippingCents: number;
  shippingServiceId: string;
  shippingCompany: string;
  shippingDeliveryDays: number | null;
  items: Array<{ variantId: number; quantity: number }>;
  expectedSubtotalCents: number;
};

type VariantProductRow = {
  variantId: number;
  productId: number;
  size: string;
  stock: number;
  productName: string;
  productSlug: string;
  priceCents: number;
  productActive: boolean;
  categoryActive: boolean;
  imageUrl: string | null;
};

async function generateOrderNumber(db: Db) {
  const date = new Date();
  const stamp = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const suffix = String(randomInt(1000, 10000));
    const candidate = `ZV-${stamp}-${suffix}`;
    const exists = await db
      .prepare("SELECT id FROM orders WHERE order_number = ?")
      .get<{ id: number }>(candidate);
    if (!exists) return candidate;
  }

  return `ZV-${stamp}-${Date.now().toString().slice(-6)}`;
}

export async function placeOrder(input: PlaceOrderInput) {
  const db = getDb();

  const run = db.transaction(async (tx) => {
    const rows: VariantProductRow[] = [];

    for (const item of input.items) {
      const row = await tx
        .prepare(
          `SELECT
            v.id AS "variantId",
            v.product_id AS "productId",
            v.size,
            v.stock,
            p.name AS "productName",
            p.slug AS "productSlug",
            p.price_cents AS "priceCents",
            p.is_active AS "productActive",
            c.is_active AS "categoryActive",
            (
              SELECT i.url FROM product_images i
              WHERE i.product_id = p.id ORDER BY i.sort_order, i.id LIMIT 1
            ) AS "imageUrl"
           FROM product_variants v
           JOIN products p ON p.id = v.product_id
           JOIN categories c ON c.id = p.category_id
           WHERE v.id = ?
           FOR UPDATE OF v`,
        )
        .get<VariantProductRow>(item.variantId);

      if (!row) {
        throw new OrderError(
          "Um dos itens não está mais disponível. Volte ao carrinho e revise sua seleção.",
          "ITEM_UNAVAILABLE",
        );
      }

      if (!row.productActive || !row.categoryActive) {
        throw new OrderError(
          `O produto "${row.productName}" não está mais disponível.`,
          "PRODUCT_INACTIVE",
        );
      }

      if (item.quantity > row.stock) {
        throw new OrderError(
          row.stock === 0
            ? `"${row.productName}" (${row.size}) esgotou.`
            : `Restam apenas ${row.stock} unidade(s) de "${row.productName}" (${row.size}).`,
          "INSUFFICIENT_STOCK",
        );
      }

      rows.push({ ...row, stock: item.quantity });
    }

    const subtotalCents = rows.reduce(
      (total, row, index) =>
        total + row.priceCents * input.items[index].quantity,
      0,
    );

    if (subtotalCents !== input.expectedSubtotalCents) {
      throw new OrderError(
        "Os preços dos produtos foram atualizados. Volte ao carrinho para revisar antes de finalizar.",
        "PRICE_CHANGED",
      );
    }

    let customer = await tx
      .prepare("SELECT id FROM customers WHERE lower(email) = lower(?)")
      .get<{ id: number }>(input.customerEmail);

    const now = new Date().toISOString();

    if (customer) {
      await tx
        .prepare(
          "UPDATE customers SET name = ?, phone = ?, document = ? WHERE id = ?",
        )
        .run(
          input.customerName,
          input.customerPhone,
          input.customerDocument,
          customer.id,
        );
    } else {
      const result = await tx
        .prepare(
          "INSERT INTO customers (name, email, phone, document, created_at) VALUES (?, ?, ?, ?, ?) RETURNING id",
        )
        .run(
          input.customerName,
          input.customerEmail,
          input.customerPhone,
          input.customerDocument,
          now,
        );
      customer = { id: Number(result.lastInsertRowid) };
    }

    const orderNumber = await generateOrderNumber(tx);
    const publicToken = randomBytes(24).toString("hex");
    const shippingCents = Math.max(0, Math.round(input.shippingCents));
    const totalCents = subtotalCents + shippingCents;

    const orderResult = await tx
      .prepare(
        `INSERT INTO orders
          (order_number, public_token, customer_id, status, payment_method,
           shipping_method, shipping_cents, shipping_service_id,
           shipping_company, shipping_delivery_days, subtotal_cents,
           total_cents, customer_name, customer_email, customer_phone,
           customer_document, address_cep, address_street, address_number,
           address_complement, address_neighborhood, address_city,
           address_state, notes, created_at, updated_at)
         VALUES (?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?, ?, ?,
           ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING id`,
      )
      .run(
        orderNumber,
        publicToken,
        customer.id,
        input.paymentMethod,
        input.shippingMethod,
        shippingCents,
        input.shippingServiceId,
        input.shippingCompany,
        input.shippingDeliveryDays,
        subtotalCents,
        totalCents,
        input.customerName,
        input.customerEmail,
        onlyDigits(input.customerPhone),
        onlyDigits(input.customerDocument),
        onlyDigits(input.addressCep),
        input.addressStreet,
        input.addressNumber,
        input.addressComplement,
        input.addressNeighborhood,
        input.addressCity,
        input.addressState,
        input.notes,
        now,
        now,
      );

    const orderId = Number(orderResult.lastInsertRowid);
    const insertItem = tx.prepare(
      `INSERT INTO order_items
        (order_id, product_id, variant_id, product_name, product_slug,
         image_url, size, unit_price_cents, quantity, line_total_cents)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    const decrementStock = tx.prepare(
      "UPDATE product_variants SET stock = stock - ? WHERE id = ? AND stock >= ?",
    );

    for (const [index, row] of rows.entries()) {
      const quantity = input.items[index].quantity;
      const lineTotal = row.priceCents * quantity;
      await insertItem.run(
        orderId,
        row.productId,
        row.variantId,
        row.productName,
        row.productSlug,
        row.imageUrl ?? "",
        row.size,
        row.priceCents,
        quantity,
        lineTotal,
      );
      const result = await decrementStock.run(
        quantity,
        row.variantId,
        quantity,
      );
      if (result.changes !== 1) {
        throw new OrderError(
          `O estoque de "${row.productName}" (${row.size}) foi alterado. Revise o carrinho.`,
          "STOCK_CHANGED",
        );
      }
    }

    return {
      orderNumber,
      publicToken,
      orderId,
      subtotalCents,
      shippingCents,
      totalCents,
    };
  });

  return run();
}

export const orderStatusTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ["confirmed", "canceled"],
  confirmed: ["processing", "canceled"],
  processing: ["shipped", "canceled"],
  shipped: ["delivered"],
  delivered: [],
  canceled: [],
};

export async function deleteOrderSafely(orderId: number) {
  const run = getDb().transaction(async (tx: Db) => {
    const order = await tx
      .prepare("SELECT id, status FROM orders WHERE id = ? FOR UPDATE")
      .get<{ id: number; status: OrderStatus }>(orderId);

    if (!order) {
      return { ok: false as const, error: "Pedido não encontrado." };
    }

    if (order.status !== "pending_payment" && order.status !== "canceled") {
      return {
        ok: false as const,
        error: "Cancele o pedido antes de excluir.",
      };
    }

    if (order.status === "pending_payment") {
      const items = await tx
        .prepare(
          `SELECT variant_id AS "variantId", quantity
           FROM order_items WHERE order_id = ?`,
        )
        .all<{ variantId: number | null; quantity: number }>(orderId);
      const restore = tx.prepare(
        "UPDATE product_variants SET stock = stock + ? WHERE id = ?",
      );
      for (const item of items) {
        if (item.variantId) {
          await restore.run(item.quantity, item.variantId);
        }
      }
    }

    await tx
      .prepare("DELETE FROM order_items WHERE order_id = ?")
      .run(orderId);
    await tx.prepare("DELETE FROM orders WHERE id = ?").run(orderId);

    return { ok: true as const };
  });

  return run();
}

export async function expirePendingOrders(maxAgeHours = 24) {
  const cutoff = new Date(Date.now() - maxAgeHours * 60 * 60 * 1000).toISOString();
  const run = getDb().transaction(async (tx: Db) => {
    const orders = await tx
      .prepare(
        `SELECT id FROM orders
         WHERE status = 'pending_payment' AND created_at < ?
         ORDER BY id
         FOR UPDATE SKIP LOCKED`,
      )
      .all<{ id: number }>(cutoff);
    const cancel = tx.prepare(
      `UPDATE orders SET status = 'canceled', updated_at = ?
       WHERE id = ? AND status = 'pending_payment'
       RETURNING id`,
    );
    const items = tx.prepare(
      `SELECT variant_id AS "variantId", quantity
       FROM order_items WHERE order_id = ?`,
    );
    const restoreStock = tx.prepare(
      "UPDATE product_variants SET stock = stock + ? WHERE id = ?",
    );
    const now = new Date().toISOString();
    let expired = 0;

    for (const order of orders) {
      const changed = await cancel.get<{ id: number }>(now, order.id);
      if (!changed) continue;
      const orderItems = await items.all<{
        variantId: number | null;
        quantity: number;
      }>(order.id);
      for (const item of orderItems) {
        if (item.variantId) {
          await restoreStock.run(item.quantity, item.variantId);
        }
      }
      expired += 1;
    }

    return expired;
  });

  return run();
}

export async function updateOrderStatus(
  orderId: number,
  nextStatus: OrderStatus,
  trackingCode?: string | null,
) {
  const run = getDb().transaction(async (tx) => {
    const order = await tx
      .prepare("SELECT id, status FROM orders WHERE id = ? FOR UPDATE")
      .get<{ id: number; status: OrderStatus }>(orderId);

    if (!order) {
      return { ok: false as const, error: "Pedido não encontrado." };
    }

    if (order.status === nextStatus) {
      return { ok: true as const };
    }

    if (!orderStatusTransitions[order.status].includes(nextStatus)) {
      return {
        ok: false as const,
        error: "Essa alteração de status não é permitida.",
      };
    }

    if (nextStatus === "canceled") {
      const items = await tx
        .prepare(
          `SELECT variant_id AS "variantId", quantity
           FROM order_items WHERE order_id = ?`,
        )
        .all<{ variantId: number | null; quantity: number }>(orderId);
      const restore = tx.prepare(
        "UPDATE product_variants SET stock = stock + ? WHERE id = ?",
      );
      for (const item of items) {
        if (item.variantId) {
          await restore.run(item.quantity, item.variantId);
        }
      }
    }

    const tracking =
      nextStatus === "shipped" && trackingCode?.trim()
        ? trackingCode.trim()
        : null;
    await tx
      .prepare(
        "UPDATE orders SET status = ?, tracking_code = COALESCE(?, tracking_code), updated_at = ? WHERE id = ?",
      )
      .run(nextStatus, tracking, new Date().toISOString(), orderId);

    return { ok: true as const };
  });

  return run();
}
