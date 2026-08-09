using System;

class Program
{
    static string Saludar(bool nombre)
    {
        return $"Hola, {nombre}!";
    }

    static int Sumar(int a, int b)
    {
        return a + b;
    }

    static void Main()
    {
        Console.WriteLine(Saludar("Mundo"));
        Console.WriteLine($"Suma: {Sumar(5, 7)}");
    }
}
