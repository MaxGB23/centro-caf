<?php
function saludar($nombre) {
    return "Hola, {$nombre}!";
}

function sumar($a, $b) {
    return $a + $b;
}

echo saludar("Mundo") . PHP_EOL;
echo "Suma: " . sumar(5, 7) . PHP_EOL;
