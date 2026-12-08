package com.opticafalcon.api.util;

import jakarta.json.JsonArray;
import jakarta.json.JsonNumber;
import jakarta.json.JsonObject;
import jakarta.json.JsonString;
import jakarta.json.JsonValue;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Conversión mínima entre JSON y estructuras Java (Map, List, String, BigDecimal, Boolean). */
public final class Json {

    private Json() {
    }

    /** Serializa Map/List/String/Number/Boolean/null a texto JSON. */
    public static String escribir(Object valor) {
        StringBuilder sb = new StringBuilder();
        escribir(sb, valor);
        return sb.toString();
    }

    public static Map<String, Object> objeto(Object... pares) {
        Map<String, Object> mapa = new LinkedHashMap<>();
        for (int i = 0; i < pares.length; i += 2) {
            mapa.put((String) pares[i], pares[i + 1]);
        }
        return mapa;
    }

    private static void escribir(StringBuilder sb, Object valor) {
        if (valor == null) {
            sb.append("null");
        } else if (valor instanceof String) {
            cadena(sb, (String) valor);
        } else if (valor instanceof BigDecimal) {
            sb.append(((BigDecimal) valor).toPlainString());
        } else if (valor instanceof Number || valor instanceof Boolean) {
            sb.append(valor);
        } else if (valor instanceof Map) {
            sb.append('{');
            boolean primero = true;
            for (Map.Entry<?, ?> e : ((Map<?, ?>) valor).entrySet()) {
                if (!primero) {
                    sb.append(',');
                }
                primero = false;
                cadena(sb, String.valueOf(e.getKey()));
                sb.append(':');
                escribir(sb, e.getValue());
            }
            sb.append('}');
        } else if (valor instanceof Iterable) {
            sb.append('[');
            boolean primero = true;
            for (Object o : (Iterable<?>) valor) {
                if (!primero) {
                    sb.append(',');
                }
                primero = false;
                escribir(sb, o);
            }
            sb.append(']');
        } else {
            cadena(sb, valor.toString());
        }
    }

    private static void cadena(StringBuilder sb, String s) {
        sb.append('"');
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"': sb.append("\\\""); break;
                case '\\': sb.append("\\\\"); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '\t': sb.append("\\t"); break;
                case '\b': sb.append("\\b"); break;
                case '\f': sb.append("\\f"); break;
                default:
                    if (c < 0x20 || c == ' ' || c == ' ') {
                        sb.append(String.format("\\u%04x", (int) c));
                    } else {
                        sb.append(c);
                    }
            }
        }
        sb.append('"');
    }

    /** Convierte un valor JSON-P (Jakarta JSON Processing) en tipos Java simples. */
    public static Object aJava(JsonValue valor) {
        switch (valor.getValueType()) {
            case OBJECT:
                Map<String, Object> mapa = new LinkedHashMap<>();
                ((JsonObject) valor).forEach((k, v) -> mapa.put(k, aJava(v)));
                return mapa;
            case ARRAY:
                List<Object> lista = new ArrayList<>();
                ((JsonArray) valor).forEach(v -> lista.add(aJava(v)));
                return lista;
            case STRING:
                return ((JsonString) valor).getString();
            case NUMBER:
                return ((JsonNumber) valor).bigDecimalValue();
            case TRUE:
                return Boolean.TRUE;
            case FALSE:
                return Boolean.FALSE;
            default:
                return null;
        }
    }
}
