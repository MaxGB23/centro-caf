def saludar(nombre: str) -> str:
    """Devuelve un saludo con el nombre recibido."""
    return f"Hola, {nombre}!"


if __name__ == "__main__":
    usuario = "Mundo"
    print(saludar(usuario))
    print(saludar("huevo"))