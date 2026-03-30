import { Elysia, t } from 'elysia';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const app = new Elysia()

  // Lab 1: ดึงข้อมูลสินค้า (GET)
  .get('/inventory', async ({ query }) => {
    const isLowStock = query.low_stock === 'true';
    return await db.product.findMany({
      where: isLowStock ? { quantity: { lte: 10 } } : {},
      orderBy: { name: 'asc' }
    });
  }, {
    query: t.Object({ low_stock: t.Optional(t.String()) })
  })

  // Lab 2: เพิ่มสินค้าใหม่ (POST) พร้อม Validation
  .post('/inventory', async ({ body }) => {
    return await db.product.create({ data: body });
  }, {
    body: t.Object({
      name: t.String({ minLength: 1 }),
      sku: t.String({ minLength: 1 }),
      zone: t.String({ minLength: 1 }),
      quantity: t.Optional(t.Number({ default: 0, minimum: 0 }))
    })
  })

  // Lab 3: ปรับสต็อก (PATCH) - ใช้ { "change": 10 }
  .patch('/inventory/:id/adjust', async ({ params: { id }, body, set }) => {
    try {
      return await db.product.update({
        where: { id },
        data: { quantity: { increment: body.change } }
      });
    } catch (e) {
      set.status = 404;
      return { message: "ไม่พบสินค้านี้" };
    }
  }, {
    body: t.Object({ change: t.Number() })
  })

  // Lab 4: ลบสินค้า (DELETE) - ตรวจสอบว่าต้องเป็น 0 ก่อนลบ
  .delete('/inventory/:id', async ({ params: { id }, set }) => {
    const item = await db.product.findUnique({ where: { id } });
    if (!item) {
      set.status = 404;
      return { message: "ไม่พบสินค้า" };
    }
    if (item.quantity > 0) {
      set.status = 400;
      return { message: "ไม่สามารถลบสินค้าที่ยังมีอยู่ในสต็อกได้" };
    }
    await db.product.delete({ where: { id } });
    return { message: "ลบสำเร็จ" };
  })

  .listen(3000);

console.log(`🚀 API is running at ${app.server?.hostname}:${app.server?.port}`);