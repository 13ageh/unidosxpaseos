// Permisos que el super admin puede dar a cada persona del staff.
const CATALOGO = [
    { clave: 'tickets', nombre: 'Atender reportes', descripcion: 'Ver los reportes de los colonos y cambiar su estado' },
    { clave: 'events', nombre: 'Gestionar actividades', descripcion: 'Crear, editar y borrar actividades y bazares' },
    { clave: 'payments', nombre: 'Ver pagos de bazar', descripcion: 'Consultar los pagos de los expositores' },
    { clave: 'users_view', nombre: 'Ver usuarios', descripcion: 'Ver la lista de usuarios registrados' },
    { clave: 'users_create', nombre: 'Crear usuarios', descripcion: 'Registrar colonos y expositores' }
];
const CLAVES = CATALOGO.map(p => p.clave);

// Permisos reales de una cuenta según su rol y lo guardado en la base
function efectivos(role, guardados) {
    if (role === 'super_admin') return CLAVES;
    if (role !== 'staff_admin') return [];
    if (guardados === null || guardados === undefined) return CLAVES;
    return String(guardados).split(',').map(c => c.trim()).filter(c => CLAVES.includes(c));
}

module.exports = { CATALOGO, CLAVES, efectivos };
