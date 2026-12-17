-- Los reportes con estado vacío (error por 'Cerrado') vuelven a 'Abierto'
UPDATE requests SET status = 'Abierto' WHERE status = '';
