const express = require('express');
const crypto = require('crypto');
const pool = require('../config/db');
const permitir = require('../middleware/auth');

const router = express.Router();
const SITIO = process.env.SITE_URL || 'https://unidosxpaseos.com.mx';
const API = process.env.API_URL || 'https://api.unidosxpaseos.com.mx';

// Fecha de hoy en México (el servidor puede estar en otra zona horaria)
const hoy = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());

async function mercadoPago(ruta, cuerpo) {
    const res = await fetch('https://api.mercadopago.com' + ruta, {
        method: cuerpo ? 'POST' : 'GET',
        headers: {
            'Authorization': `Bearer ${process.env.MP_ACCESS_TOKEN}`,
            'Content-Type': 'application/json'
        },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
    });
    const datos = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(`Mercado Pago ${res.status}: ${datos.message || ''}`);
    return datos;
}

const ESTADOS = {
    approved: 'aprobado', pending: 'pendiente', in_process: 'pendiente',
    rejected: 'rechazado', cancelled: 'rechazado',
    refunded: 'reembolsado', charged_back: 'reembolsado'
};

// El estado SIEMPRE sale de lo que responde Mercado Pago, nunca del navegador
async function aplicarPago(pago) {
    const [filas] = await pool.query('SELECT * FROM bazar_payments WHERE id = ?', [pago.external_reference || '']);
    const registro = filas[0];
    let estado = ESTADOS[pago.status];
    if (!registro || !estado) return;

    // Un pago ya aprobado solo cambia si ese mismo cobro se reembolsa
    if (registro.status === 'aprobado' && String(pago.id) !== registro.mp_payment_id) {
        if (estado === 'aprobado') console.warn('Posible pago doble en Mercado Pago:', pago.id);
        return;
    }
    if (estado === 'aprobado' &&
        (pago.currency_id !== 'MXN' || Number(pago.transaction_amount) < Number(registro.amount))) {
        estado = 'revisar';
    }
    await pool.query('UPDATE bazar_payments SET status = ?, mp_payment_id = ? WHERE id = ?',
        [estado, String(pago.id), registro.id]);
}

// Respaldo por si el aviso de Mercado Pago no llega
async function revisarPendientes(filas) {
    const abiertos = filas.filter(f => ['iniciado', 'pendiente', 'rechazado'].includes(f.status)).slice(0, 10);
    for (const fila of abiertos) {
        try {
            const { results = [] } = await mercadoPago(
                `/v1/payments/search?external_reference=${fila.id}&sort=date_created&criteria=desc`);
            const pago = results.find(r => r.status === 'approved') || results[0];
            if (pago) await aplicarPago(pago);
        } catch (error) {
            console.error('No se pudo revisar el pago:', error.message);
        }
    }
    return abiertos.length > 0;
}

// Expositor: bazares abiertos y sus pagos
router.get('/mis-bazares', permitir('expositor'), async (req, res) => {
    try {
        const consulta = 'SELECT * FROM bazar_payments WHERE user_id = ? ORDER BY created_at DESC';
        let [pagos] = await pool.query(consulta, [req.user.id]);
        if (await revisarPendientes(pagos)) [pagos] = await pool.query(consulta, [req.user.id]);

        const [bazares] = await pool.query(
            `SELECT id, title, dateDay, dateMonth, location, time, description, fee,
                    DATE_FORMAT(payment_deadline, '%Y-%m-%d') AS deadline
             FROM events WHERE fee > 0 AND payment_deadline >= ? ORDER BY payment_deadline`, [hoy()]);
        res.json({ bazares, pagos });
    } catch (error) {
        console.error('Error al cargar bazares:', error);
        res.status(500).json({ error: 'No se pudieron cargar los bazares' });
    }
});

// Expositor: iniciar el pago. El monto se toma de la base, no del navegador.
router.post('/pagar', permitir('expositor'), async (req, res) => {
    try {
        const [bazares] = await pool.query(
            `SELECT id, title, fee, DATE_FORMAT(payment_deadline, '%Y-%m-%d') AS deadline
             FROM events WHERE id = ? AND fee > 0 AND payment_deadline >= ?`,
            [req.body?.event_id || '', hoy()]);
        const bazar = bazares[0];
        if (!bazar) return res.status(400).json({ error: 'Este bazar ya no recibe pagos' });

        const [usuarios] = await pool.query('SELECT first_name, last_name, email FROM users WHERE id = ?', [req.user.id]);
        const usuario = usuarios[0];

        const consulta = 'SELECT * FROM bazar_payments WHERE user_id = ? AND event_id = ?';
        let [pagos] = await pool.query(consulta, [req.user.id, String(bazar.id)]);
        if (pagos[0]) {
            await revisarPendientes(pagos);
            [pagos] = await pool.query(consulta, [req.user.id, String(bazar.id)]);
        }
        let registro = pagos[0];
        if (registro && ['aprobado', 'pendiente', 'revisar'].includes(registro.status)) {
            return res.status(409).json({ error: 'Ya tienes un pago registrado para este bazar' });
        }
        if (registro) {
            await pool.query('UPDATE bazar_payments SET amount = ? WHERE id = ?', [bazar.fee, registro.id]);
        } else {
            registro = { id: crypto.randomUUID() };
            await pool.query(
                `INSERT INTO bazar_payments (id, event_id, event_title, user_id, user_name, user_email, amount)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [registro.id, String(bazar.id), bazar.title, req.user.id,
                 `${usuario.first_name} ${usuario.last_name || ''}`.trim(), usuario.email, bazar.fee]);
        }

        const preferencia = await mercadoPago('/checkout/preferences', {
            items: [{
                id: String(bazar.id), title: `Participación: ${bazar.title}`,
                quantity: 1, unit_price: Number(bazar.fee), currency_id: 'MXN'
            }],
            payer: { email: usuario.email },
            external_reference: registro.id,
            notification_url: `${API}/api/pagos/webhook`,
            back_urls: {
                success: `${SITIO}/expositor.html`,
                pending: `${SITIO}/expositor.html`,
                failure: `${SITIO}/expositor.html`
            },
            auto_return: 'approved',
            // Sin pagos en efectivo, que pueden acreditarse después del bazar
            payment_methods: { excluded_payment_types: [{ id: 'ticket' }, { id: 'atm' }] },
            expires: true,
            expiration_date_to: `${bazar.deadline}T23:59:59.000-06:00`
        });
        res.json({ url: preferencia.init_point });
    } catch (error) {
        console.error('Error al iniciar el pago:', error);
        res.status(500).json({ error: 'No se pudo iniciar el pago. Intenta más tarde.' });
    }
});

// Administración: quién ha pagado
router.get('/', permitir('staff_admin', 'super_admin'), async (req, res) => {
    try {
        const consulta = 'SELECT * FROM bazar_payments ORDER BY created_at DESC';
        let [pagos] = await pool.query(consulta);
        if (await revisarPendientes(pagos)) [pagos] = await pool.query(consulta);
        res.json(pagos);
    } catch (error) {
        console.error('Error al obtener pagos:', error);
        res.status(500).json({ error: 'Error al obtener los pagos' });
    }
});

function firmaValida(req, id) {
    const secreto = process.env.MP_WEBHOOK_SECRET;
    if (!secreto) return true; // aun así el pago se confirma consultando a Mercado Pago
    const partes = Object.fromEntries(
        String(req.headers['x-signature'] || '').split(',').map(p => p.trim().split('=')));
    const solicitud = req.headers['x-request-id'];
    const mensaje = `id:${id.toLowerCase()};` +
        (solicitud ? `request-id:${solicitud};` : '') + `ts:${partes.ts};`;
    const esperado = Buffer.from(crypto.createHmac('sha256', secreto).update(mensaje).digest('hex'));
    const recibido = Buffer.from(String(partes.v1 || ''));
    return esperado.length === recibido.length && crypto.timingSafeEqual(esperado, recibido);
}

// Aviso automático de Mercado Pago
router.post('/webhook', async (req, res) => {
    const id = String(req.query['data.id'] || req.body?.data?.id || '');
    const tipo = req.query.type || req.body?.type;
    if (tipo !== 'payment' || !/^\d+$/.test(id)) return res.sendStatus(200);
    if (!firmaValida(req, id)) return res.sendStatus(401);
    try {
        await aplicarPago(await mercadoPago(`/v1/payments/${id}`));
        res.sendStatus(200);
    } catch (error) {
        console.error('Error en el aviso de pago:', error.message);
        res.sendStatus(500); // Mercado Pago lo vuelve a intentar
    }
});

module.exports = router;
