function saludar(nombre: string): string {
  return `Hola, ${nombre}!`;
}

function sumar(a: number, b: number): number {
  return a + b;
}

console.log(saludar('Mundo'));
console.log('Suma:', sumar(5, 7));
