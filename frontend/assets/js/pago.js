/*
 * Métodos de pago del pedido: tarjeta de crédito/débito, Yape y efectivo.
 * Pago de demostración: los datos de la tarjeta y el código de Yape solo se validan
 * en el navegador. Al servidor solo llega el método, la marca y los 4 últimos dígitos.
 */
(function () {
    "use strict";

    const form = document.querySelector("form[data-tipo='pedidos']");
    const boton = document.getElementById("botonPagar");
    const paneles = {
        CREDITO: document.getElementById("panelTarjeta"),
        DEBITO: document.getElementById("panelTarjeta"),
        YAPE: document.getElementById("panelYape"),
        EFECTIVO: document.getElementById("panelEfectivo")
    };
    const numero = document.getElementById("tarjetaNumero");
    const marcaImg = document.getElementById("tarjetaMarca");
    const titular = document.getElementById("tarjetaTitular");
    const vence = document.getElementById("tarjetaVence");
    const cvv = document.getElementById("tarjetaCvv");
    const cajasYape = Array.from(document.querySelectorAll("#yapeCodigo input"));

    const marcas = [
        { id: "amex", nombre: "American Express", patron: /^3[47]/, largo: [15], cvv: 4 },
        { id: "diners", nombre: "Diners Club", patron: /^3(0[0-5]|[68])/, largo: [14], cvv: 3 },
        { id: "visa", nombre: "Visa", patron: /^4/, largo: [13, 16, 19], cvv: 3 },
        { id: "mastercard", nombre: "Mastercard", patron: /^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/, largo: [16], cvv: 3 }
    ];

    const celularYape = document.getElementById("yapeCelular");

    function metodo() {
        const elegido = form.querySelector("input[name='metodo_pago']:checked");
        return elegido ? elegido.value : "";
    }

    function digitos(texto) {
        return String(texto).replace(/\D/g, "");
    }

    function marcaDe(num) {
        return marcas.find((m) => m.patron.test(num)) || null;
    }

    function luhn(num) {
        let suma = 0;
        for (let i = 0; i < num.length; i++) {
            let d = Number(num[num.length - 1 - i]);
            if (i % 2 === 1) {
                d *= 2;
                if (d > 9) d -= 9;
            }
            suma += d;
        }
        return suma % 10 === 0;
    }

    function actualizarBoton() {
        const total = window.OpticaCart.formatPrice(window.OpticaCart.total());
        document.querySelectorAll("[data-total]").forEach((el) => { el.textContent = total; });
        const m = metodo();
        boton.textContent = m === "EFECTIVO" || !m ? "Confirmar pedido" : `Pagar ${total}`;
    }

    /* ---------- Cambio de método ---------- */
    form.querySelectorAll("input[name='metodo_pago']").forEach((radio) => {
        radio.addEventListener("change", () => {
            Object.values(paneles).forEach((p) => { p.hidden = true; });
            paneles[radio.value].hidden = false;
            form.querySelectorAll(".pay-option").forEach((o) => o.classList.toggle("is-selected", o.contains(radio)));
            actualizarBoton();
            const aviso = form.querySelector(".form-status");
            aviso.textContent = "";
            aviso.classList.remove("is-error");
            const primero = paneles[radio.value].querySelector("input");
            if (primero) primero.focus();
        });
    });

    /* ---------- Formato de la tarjeta ---------- */
    numero.addEventListener("input", () => {
        const num = digitos(numero.value).slice(0, 19);
        const marca = marcaDe(num);
        const grupos = marca && marca.id === "amex"
            ? [num.slice(0, 4), num.slice(4, 10), num.slice(10, 15)]
            : num.match(/.{1,4}/g) || [];
        numero.value = grupos.filter(Boolean).join(" ");
        marcaImg.hidden = !marca;
        if (marca) {
            marcaImg.src = `assets/img/pagos/${marca.id}.png`;
            marcaImg.alt = marca.nombre;
        }
        cvv.maxLength = marca ? marca.cvv : 4;
    });

    vence.addEventListener("input", (event) => {
        let v = digitos(vence.value).slice(0, 4);
        if (v.length === 1 && Number(v) > 1) v = "0" + v;
        vence.value = v.length > 2 || (v.length === 2 && event.inputType !== "deleteContentBackward") ? `${v.slice(0, 2)}/${v.slice(2)}` : v;
    });

    cvv.addEventListener("input", () => { cvv.value = digitos(cvv.value); });
    titular.addEventListener("input", () => { titular.value = titular.value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'-]/g, ""); });

    /* ---------- Yape: celular (9 dígitos) ---------- */
    celularYape.addEventListener("input", () => {
        const d = digitos(celularYape.value).slice(0, 9);
        celularYape.value = (d.match(/.{1,3}/g) || []).join(" ");
        if (d.length === 9) cajasYape[0].focus();
    });

    /* ---------- Cajas del código de Yape ---------- */
    cajasYape.forEach((caja, i) => {
        caja.addEventListener("input", () => {
            caja.value = digitos(caja.value).slice(-1);
            if (caja.value && cajasYape[i + 1]) cajasYape[i + 1].focus();
        });
        caja.addEventListener("keydown", (event) => {
            if (event.key === "Backspace" && !caja.value && cajasYape[i - 1]) {
                cajasYape[i - 1].focus();
            } else if (event.key === "ArrowLeft" && cajasYape[i - 1]) {
                cajasYape[i - 1].focus();
            } else if (event.key === "ArrowRight" && cajasYape[i + 1]) {
                cajasYape[i + 1].focus();
            }
        });
        caja.addEventListener("paste", (event) => {
            const pegado = digitos((event.clipboardData || window.clipboardData).getData("text")).slice(0, 6);
            if (!pegado) return;
            event.preventDefault();
            pegado.split("").forEach((d, j) => { if (cajasYape[j]) cajasYape[j].value = d; });
            cajasYape[Math.min(pegado.length, 6) - 1].focus();
        });
    });

    /* ---------- Validación ---------- */
    function error(mensaje, campo) {
        if (campo) campo.focus();
        return { ok: false, mensaje };
    }

    function validarTarjeta(tipo) {
        const num = digitos(numero.value);
        const marca = marcaDe(num);
        if (!marca) return error("Ingresa un número de tarjeta Visa, Mastercard, American Express o Diners.", numero);
        if (!marca.largo.includes(num.length) || !luhn(num)) return error("El número de tarjeta no es válido.", numero);
        if (titular.value.trim().length < 3) return error("Ingresa el nombre del titular de la tarjeta.", titular);

        const partes = /^(\d{2})\/(\d{2})$/.exec(vence.value);
        if (!partes) return error("Ingresa la fecha de vencimiento como MM/AA.", vence);
        const mes = Number(partes[1]);
        const anio = 2000 + Number(partes[2]);
        const hoy = new Date();
        const finDeMes = new Date(anio, mes, 0, 23, 59, 59);
        if (mes < 1 || mes > 12) return error("El mes de vencimiento no es válido.", vence);
        if (finDeMes < hoy) return error("La tarjeta está vencida.", vence);
        if (anio > hoy.getFullYear() + 15) return error("La fecha de vencimiento no es válida.", vence);

        if (cvv.value.length !== marca.cvv) return error(`El código de seguridad debe tener ${marca.cvv} dígitos.`, cvv);

        return {
            ok: true,
            datos: {
                metodo_pago: tipo,
                pago_detalle: `${marca.nombre} •••• ${num.slice(-4)}`,
                estado_pago: "PAGADO"
            }
        };
    }

    function validarYape() {
        const celular = digitos(celularYape.value);
        if (!/^9\d{8}$/.test(celular)) return error("Ingresa el número de celular de tu Yape (9 dígitos, empieza con 9).", celularYape);
        const codigo = cajasYape.map((c) => c.value).join("");
        if (!/^\d{6}$/.test(codigo)) {
            const vacia = cajasYape.find((c) => !c.value) || cajasYape[0];
            return error("Ingresa los 6 dígitos del código de aprobación de Yape.", vacia);
        }
        return {
            ok: true,
            datos: { metodo_pago: "YAPE", pago_detalle: `Yape ••• ${celular.slice(-3)}`, estado_pago: "PAGADO" }
        };
    }

    function validar() {
        const m = metodo();
        if (!m) return error("Elige un método de pago.", form.querySelector("input[name='metodo_pago']"));
        if (m === "CREDITO" || m === "DEBITO") return validarTarjeta(m);
        if (m === "YAPE") return validarYape();
        return { ok: true, datos: { metodo_pago: "EFECTIVO", pago_detalle: null, estado_pago: "PENDIENTE" } };
    }

    /** Simula la autorización del pago (pasarela de demostración). */
    function procesar(datos) {
        const espera = datos.metodo_pago === "EFECTIVO" ? 300 : 1800;
        return new Promise((resolver) => setTimeout(resolver, espera));
    }

    function limpiar() {
        [numero, titular, vence, cvv, celularYape, ...cajasYape].forEach((c) => { c.value = ""; });
        marcaImg.hidden = true;
    }

    window.OpticaCart.onChange(actualizarBoton);
    actualizarBoton();

    window.OpticaPago = { validar, procesar, limpiar, actualizarBoton };
})();
