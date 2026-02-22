# 🔍 Flujo de Búsqueda en el Dashboard

Este documento describe cómo se procesan los datos desde que el usuario escribe en el searchbar hasta que se muestran los resultados en la tabla.

### 🗄️ Modelo Prisma

```prisma
model Client {
  id           String          @id @default(uuid())
  name         String
  age          Int
  pathology    String
  email        String?
  phone        String?
  notes        String?
  status       ClientStatus    @default(Activo)
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt
  appointments Appointment[]
  packages     ClientPackage[]

  @@map("clients")
}
```


## 🏗️ Resumen de Arquitectura

El sistema utiliza un patrón de **Server-side Filtering** sincronizado mediante la URL, lo que permite que las búsquedas sean compartibles (deep linking) y eficientes (solo se descargan los datos necesarios).

### Componentes Clave:
1. **Página de Servidor (`DashboardPage`)**: Punto de entrada que recibe los `searchParams` y solicita los datos.
2. **Componente de Tabla (`ClientsTable`)**: Componente de cliente que gestiona el estado de la tabla y la sincronización con la URL vía `nuqs`.
3. **Barra de Filtros (`ClientsSearchFilter`)**: Componente de cliente que maneja el input del usuario y el debounce.
4. **Capa de Datos (`getDashboardClientsBase`)**: Función encargada de realizar la consulta a Prisma con los filtros aplicados.

---

## 🌊 Flujo paso a paso

### 1. Entrada del Usuario (Client Side)
- El usuario escribe en el input de `ClientsSearchFilter`.
- El componente mantiene un estado local (`localSearch`) para que el input se sienta fluido e instantáneo.

### 2. Debounce y Sincronización de URL
- Un `useEffect` espera **650ms** de inactividad del usuario (debounce).
- Una vez transcurrido el tiempo, se llama a `setQueryParams` (de la librería `nuqs`).
- **Importante**: Se usa `{ shallow: false }`. Esto le indica a Next.js que el cambio de URL debe notificar al servidor para una re-evaluación del Server Component.

### 3. Detección en el Servidor (Next.js 15)
- El objeto `searchParams` en `DashboardPage` se actualiza.
- Al ser una página de servidor, Next.js vuelve a ejecutar el cuerpo de la función `DashboardPage`.

### 4. Validación de Parámetros
- Se utiliza `validateDashboardParams(params)` (basado en **Zod**).
- Esto garantiza que los valores que llegan a la base de datos (como `page`, `pageSize`, `search`) sean del tipo correcto y evita inyecciones o errores de tipo.

### 5. Consulta a la Base de Datos (Prisma)
- Se llama a `getDashboardClientsBase({ search, page, ... })`.
- Prisma genera una consulta SQL con una cláusula `contains` y `mode: 'insensitive'` sobre el campo `name` (y potencialmente otros campos en el futuro).
- Si hay un filtro de `status`, también se aplica en la cláusula `where`.

### 6. Re-renderizado y Entrega de Datos
- Los datos filtrados se pasan de nuevo a `ClientsTable` como props.
- El componente de React actualiza la vista con la nueva lista de clientes.

---

## 🛠️ Tecnologías Utilizadas

- **nuqs**: Sincronización de estado de React con parámetros de búsqueda de URL.
- **Zod**: Validación estricta de parámetros en el servidor.
- **Prisma**: ORM para realizar la búsqueda eficiente en PostgreSQL.
- **Debounce**: Optimización para evitar saturar el servidor con peticiones mientras el usuario escribe.

---

## 📌 Ejemplo de Código (Lógica de Búsqueda)

```typescript
// En ClientsSearchFilter.tsx
useEffect(() => {
  const timer = setTimeout(() => {
    const trimmedSearch = localSearch.trim();
    if (trimmedSearch !== (search || "")) {
      setQueryParams({
        search: trimmedSearch || null,
        page: 1, // Siempre reseteamos a la página 1 al buscar
      });
    }
  }, 650);
  return () => clearTimeout(timer);
}, [localSearch]);
```


# 📊 Estrategia de Búsqueda y Indexación por Tamaño de Tabla

Este documento sirve como guía práctica para decidir **cuándo optimizar**, **qué índices usar** y **cómo escalar** el search del dashboard conforme crezca la tabla de clientes.

---

# ✅ Estado Actual (Tu caso hoy)

**Datos actuales:**

* ~40 clientes
* Server-side filtering
* Debounce
* Paginación server-side
* Prisma `contains` + `insensitive`

## 🟢 Veredicto

👉 **Tu implementación actual es correcta.**
👉 **No necesitas índices todavía.**
👉 **No estás en riesgo de performance.**

### Por qué está bien

Con menos de ~10k registros:

* El seq scan es barato
* La latencia es mínima
* El costo de mantener índices puede ser innecesario
* Tu arquitectura ya está preparada para escalar

💡 **Lo más importante:** diseñaste bien el flujo desde el inicio.

---

# 🧠 Regla Mental de Escalamiento

| Tamaño tabla | Estrategia                |
| ------------ | ------------------------- |
| < 10k        | No optimizar              |
| 10k–50k      | Monitorear                |
| 50k–500k     | Trigram index             |
| 500k–5M      | Trigram + tuning          |
| > 5M         | Full-text o search engine |

---

# 📈 Escenario 1 — Tabla Pequeña (< 10k filas)

## Características

* Pocas filas
* Búsquedas rápidas incluso con seq scan
* Baja concurrencia

## ✅ Recomendación

**Mantén exactamente lo que tienes.**

```ts
where: {
  name: {
    contains: search,
    mode: 'insensitive'
  }
}
```

## 🚫 Qué NO hacer aún

* No agregar índices por ansiedad
* No usar trigram todavía
* No complicar la arquitectura

## 🎯 Señales para avanzar

Empieza a medir cuando:

* queries > 100ms
* tabla > 10k
* usuarios concurrentes suben

---

# 📊 Escenario 2 — Tabla Mediana (10k – 50k)

## Características

* Seq scan empieza a notarse
* Pero aún puede ser aceptable

## ✅ Recomendación

1. Mantener implementación actual
2. Empezar a medir con:

```sql
EXPLAIN ANALYZE
```

3. Monitorear latencia real

## 🔍 Métricas a vigilar

* tiempo de query
* filas examinadas
* frecuencia de búsqueda

---

# 🚀 Escenario 3 — Tabla Grande (50k – 500k)

🔥 **Aquí es donde cambia el juego**

Tu búsqueda actual:

```sql
ILIKE '%texto%'
```

ya empieza a doler.

---

## ✅ Implementación recomendada (TRIGRAM)

### Paso 1 — habilitar extensión

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### Paso 2 — crear índice

```sql
CREATE INDEX idx_clients_name_trgm
ON clients USING gin (name gin_trgm_ops);
```

## 🎯 Beneficios

* acelera `%texto%`
* no cambias tu código Prisma
* mejora brutal en búsquedas

## ⚠️ Costos

* índice más pesado
* inserts un poco más lentos
* más uso de RAM

👉 Vale totalmente la pena en este rango.

---

# 🧠 Escenario 4 — Tabla Muy Grande (500k – 5M)

Aquí ya estás en **territorio serio**.

## ✅ Recomendaciones

### 1. Trigram obligatorio

(igual que escenario anterior)

---

### 2. Considerar índice parcial

Si casi siempre filtras por activos:

```sql
CREATE INDEX idx_clients_active_name_trgm
ON clients USING gin (name gin_trgm_ops)
WHERE status = 'Activo';
```

## 🎯 Ventajas

* índice más pequeño
* más cacheable
* búsquedas más rápidas

---

### 3. Revisar paginación

⚠️ `skip/take` empieza a degradarse en páginas profundas.

**Considerar keyset pagination:**

```sql
WHERE name > lastName
ORDER BY name
LIMIT 20;
```

---

# 🏢 Escenario 5 — Escala Enterprise (> 5M)

Solo aquí consideras motores dedicados.

## Opciones

### 🟡 PostgreSQL Full-Text Search

Bueno para:

* relevancia básica
* múltiples campos
* stemming

---

### 🔴 Search engines externos

Solo si necesitas:

* relevancia tipo Google
* tolerancia a typos avanzada
* ranking complejo
* analytics de búsqueda

Opciones típicas:

* Elasticsearch
* Meilisearch
* OpenSearch

👉 **No overengineer antes de tiempo.**

---

# 🔍 Checklist de Decisión Rápida

## Si usas `contains`

* < 50k → tranquilo
* > 50k → trigram
* > 500k → partial index + tuning
* > 5M → evaluar FTS o search engine

---

## Si usas `startsWith`

```ts
name: { startsWith: search }
```

Entonces:

✅ B-tree normal sí sirve
✅ escala mejor
❌ pero UX peor que contains

---

# 🧪 Qué haría yo en tu proyecto hoy

## ✅ Ahora mismo

No cambies nada.

Tu sistema está:

* bien diseñado
* escalable
* limpio
* profesional

---

## 📅 Plan a futuro

* ~5k clientes → medir
* ~20k → revisar EXPLAIN
* ~50k → agregar trigram
* ~500k → optimizar paginación

---

# 🧠 Último consejo de senior

> No optimices por miedo.
> Optimiza por métricas.

Tu arquitectura ya está preparada para crecer — eso es lo realmente importante.

---

**Si quieres**, en el futuro puedo ayudarte a:

* detectar automáticamente cuándo crear el índice
* agregar observabilidad a tus queries
* o diseñar búsqueda multi-campo profesional 😏
