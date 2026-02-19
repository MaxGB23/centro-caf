# 📋 Tareas: Actualización de Enums (Position & PaymentType)

He identificado los archivos que necesitan actualizarse para reflejar los cambios realizados en `schema.prisma`. 

## 1. Módulo de Usuarios (`Position`)
- [x] **Actualizar Schema de Zod** (`src/modules/users/schemas.ts`)
    - Añadir los nuevos valores al `positionEnum`:
        - `Propietario`
        - `Asistente`
        - `Doctor`
        - `Doctora`
        - `Desarrollador`
        - `Invitado`
- [x] **Validar Selects en UI**
    - [x] `src/modules/users/components/dialogs/create-user-dialog.tsx` (Se actualiza automáticamente vía `POSITIONS`)
    - [x] `src/modules/users/components/dialogs/edit-user-dialog.tsx` (Se actualiza automáticamente vía `POSITIONS`)

## 2. Módulo de Pagos (`PaymentType`)
- [x] **Actualizar Schema de Zod** (`src/modules/payments/schemas.ts`)
    - Añadir `Transferencia` al `paymentMethodEnum`.
- [x] **Actualizar Componentes de UI** (Requieren cambios manuales ya que los items están hardcodeados)
    - [x] `src/modules/payments/components/create-payment-dialog.tsx`: Añadir opción `Transferencia` al Select.
    - [x] `src/modules/payments/components/edit-payment-dialog.tsx`: Añadir opción `Transferencia` al Select.

## 3. Base de Datos / Prisma
- [x] **Generar Cliente de Prisma**
    - Ejecutar `pnpm prisma generate` para que los tipos de `@prisma/client` reconozcan los nuevos valores.


## Proyecto listo para producción
- [x] build exitoso
- [x] deploy exitoso