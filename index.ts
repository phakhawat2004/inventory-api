import { Elysia, t } from 'elysia';
import { PrismaClient } from '@prisma/client';

const db = new PrismaClient();
const app = new Elysia();

app.get('/inventory', async ({ query }) => {
    const isLowStock = query.low_stock === 'true';
    
    return await db.product.findMany({
        where: isLowStock ? { quantity: { lte: 10 } } : {},
        orderBy: { name: 'asc' } // เรียงลำดับตามชื่อ A-Z 
    });
}, {
    query: t.Object({
        low_stock: t.Optional(t.String())
    })
});


app.post('/inventory', async ({ body }) => {
    return await db.product.create({
        data: {
            name: body.name,
            sku: body.sku,
            zone: body.zone,
            quantity: body.quantity ?? 0 
        }
    });
}, {
    body: t.Object({
        name: t.String({ minLength: 1 }), // ห้ามเป็นค่าว่าง
        sku: t.String({ minLength: 1 }),
        zone: t.String({ minLength: 1 }),
        quantity: t.Optional(t.Number())
    })
});


// ---------------------------------------------------------
app.patch('/inventory/:id/adjust', async ({ params, body, set }) => {
    try {
        return await db.product.update({
            where: { id: params.id },
            data: {
                quantity: {
                    increment: body.change // คำนวณบวก/ลบจากค่าเดิมอัตโนมัติ
                }
            }
        });
    } catch (e) {
        set.status = 404;
        return { message: 'ไม่พบสินค้าที่ต้องการแก้ไข' };
    }
}, {
    body: t.Object({
        change: t.Number()
    })
});


app.delete('/inventory/:id', async ({ params, set }) => {
    try {
        const product = await db.product.findUnique({
            where: { id: params.id }
        });

        if (!product) {
            set.status = 404;
            return { message: 'ไม่พบสินค้า' };
        }

        
        if (product.quantity > 0) {
            set.status = 400; // Bad Request
            return { message: "ไม่สามารถลบสินค้าที่ยังมีอยู่ในสต็อกได้" };
        }

        await db.product.delete({
            where: { id: params.id }
        });

        return { message: "ลบสินค้าสำเร็จ" };
    } catch (e) {
        set.status = 500;
        return { message: "เกิดข้อผิดพลาดในการลบ" };
    }
});

app.listen(3000, () => {
    console.log('🚀 API is running at localhost:3000');
});