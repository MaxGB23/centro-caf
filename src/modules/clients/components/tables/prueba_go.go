package main

import "fmt"

func saludar(nombre string) string {
	return fmt.Sprintf("Hola, %s!", nombre)
}

func sumar(a, b int) int {
	return a + b
}

func main() {
	fmt.Println(saludar("Mundo"))
	fmt.Println("Suma:", sumar(5, 7))
}
