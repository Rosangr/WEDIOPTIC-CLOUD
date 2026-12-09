/* Código de seguimiento, historial local de pedidos y comprobante en PDF. */
(function () {
    "use strict";

    const claveHistorial = "optica-falcon-pedidos";
    const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin I, O, 0 ni 1

    const estados = {
        CREADO: "Pedido recibido",
        CONFIRMADO: "Confirmado por la óptica",
        ENTREGADO: "Entregado",
        CANCELADO: "Cancelado"
    };

    const textosPago = {
        CREDITO: "Pagado con tarjeta de crédito",
        DEBITO: "Pagado con tarjeta de débito",
        YAPE: "Pagado con Yape",
        EFECTIVO: "Pago en efectivo pendiente (al recoger o recibir el pedido)"
    };

    /** Texto del pago, ej. "Pagado con tarjeta de crédito: Visa •••• 4242". */
    function describirPago(pedido) {
        const base = textosPago[pedido.metodo_pago] || "Pago por coordinar con la óptica";
        return pedido.pago_detalle && pedido.metodo_pago !== "EFECTIVO" ? `${base}: ${pedido.pago_detalle}` : base;
    }

    function generarCodigo() {
        const bytes = new Uint8Array(8);
        window.crypto.getRandomValues(bytes);
        return "OF-" + Array.from(bytes, (b) => alfabeto[b % alfabeto.length]).join("");
    }

    function historial() {
        try {
            const datos = JSON.parse(window.localStorage.getItem(claveHistorial) || "[]");
            return Array.isArray(datos) ? datos : [];
        } catch (error) {
            return [];
        }
    }

    function guardarEnHistorial(pedido) {
        try {
            const lista = historial().filter((p) => p.codigo !== pedido.codigo);
            lista.unshift(pedido);
            window.localStorage.setItem(claveHistorial, JSON.stringify(lista.slice(0, 20)));
        } catch (error) {
            console.warn("No se pudo guardar el pedido en el historial del navegador.", error);
        }
    }

    function fecha(valor) {
        const d = valor ? new Date(valor) : new Date();
        return new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short" }).format(d);
    }

    /** Genera y descarga el comprobante del pedido en PDF (usa jsPDF; si no carga, abre la impresión). */
    function descargar(pedido) {
        if (!window.jspdf || !window.jspdf.jsPDF) {
            window.print();
            return;
        }
        const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
        const verde = [13, 74, 67];
        const coral = [232, 93, 63];
        const gris = [75, 94, 91];
        const precio = (v) => window.OpticaCart.formatPrice(Number(v));
        let y = 20;

        doc.setFillColor(...verde);
        doc.rect(0, 0, 210, 34, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(20);
        doc.text("Óptica Falcón", 16, 16);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.text("Av. Lindbergh Mz. L lote 26, Villa Alejandro, Lima · opticafalconbusiness@gmail.com", 16, 24);
        doc.setFontSize(9);
        doc.text("Comprobante de pedido", 194, 16, { align: "right" });

        y = 48;
        doc.setTextColor(...verde);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.text(`Pedido ${pedido.codigo}`, 16, y);
        doc.setFontSize(10);
        doc.setTextColor(...coral);
        doc.text(estados[pedido.estado] || pedido.estado || "Pedido recibido", 194, y, { align: "right" });

        y += 9;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...gris);
        doc.text(`Cliente: ${pedido.nombre_cliente || "-"}`, 16, y);
        doc.text(`Fecha: ${fecha(pedido.creado_en)}`, 194, y, { align: "right" });

        y += 12;
        doc.setFillColor(228, 243, 240);
        doc.rect(14, y - 5, 182, 9, "F");
        doc.setTextColor(...verde);
        doc.setFont("helvetica", "bold");
        doc.text("Producto", 16, y);
        doc.text("Cant.", 128, y, { align: "right" });
        doc.text("P. unit.", 160, y, { align: "right" });
        doc.text("Subtotal", 194, y, { align: "right" });

        doc.setFont("helvetica", "normal");
        doc.setTextColor(20, 33, 31);
        (pedido.items || []).forEach((item) => {
            y += 9;
            const lineas = doc.splitTextToSize(String(item.nombre), 100);
            doc.text(lineas, 16, y);
            doc.text(String(item.cantidad), 128, y, { align: "right" });
            doc.text(precio(item.precio_soles), 160, y, { align: "right" });
            doc.text(precio(Number(item.precio_soles) * Number(item.cantidad)), 194, y, { align: "right" });
            y += (lineas.length - 1) * 5;
        });

        y += 6;
        doc.setDrawColor(220, 230, 227);
        doc.line(14, y, 196, y);
        y += 9;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(...verde);
        doc.text("Total estimado", 128, y, { align: "right" });
        doc.text(precio(pedido.total_soles), 194, y, { align: "right" });

        y += 12;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(20, 33, 31);
        doc.text(doc.splitTextToSize(`Pago: ${describirPago(pedido).replace(/•/g, "*")}`, 178), 16, y);

        if (pedido.notas) {
            y += 8;
            doc.setFont("helvetica", "normal");
            doc.setFontSize(10);
            doc.setTextColor(...gris);
            doc.text(doc.splitTextToSize(`Notas: ${pedido.notas}`, 178), 16, y);
        }

        doc.setFontSize(9);
        doc.setTextColor(...gris);
        doc.text([
            "Este documento es un comprobante de pedido y no reemplaza a una boleta o factura electrónica.",
            "Pago de demostración: no se realizó ningún cargo real.",
            "La óptica confirmará stock, pago y entrega. Consulta el estado en la página Seguimiento de pedido con tu código."
        ], 16, 275);

        doc.save(`comprobante-${pedido.codigo}.pdf`);
    }

    window.OpticaPedidos = { generarCodigo, historial, guardarEnHistorial, descargar, describirPago, estados, fecha };
})();
