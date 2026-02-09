Editar paquete dialog
- no salen los paquetes en select
- La fecha tiene una fecha del dia anterior, por lo que se usa helper incorrecto
- En tablas o lugares que mencionen "paquete relacionado", debe mostrarse el nombre del paquete, no el codigo.
- El valor inicial del debe obtenerse, no hardcodear (opcional)
export function getCreatePackageDefaults(): CreatePackageFormValues {
  return {
    packageType: "S1",
    totalPrice: 350, // Default to S1 price
    startDate: getBrowserLocalInputValue(),
  };
}