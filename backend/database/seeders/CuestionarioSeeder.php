<?php

namespace Database\Seeders;

use App\Models\Cuestionario;
use Illuminate\Database\Seeder;

class CuestionarioSeeder extends Seeder
{
    public function run(): void
    {
        $cuestionario = Cuestionario::updateOrCreate(
            ['titulo' => 'Encuesta de Emprendimiento UISEK'],
            [
                'descripcion' => 'Cuestionario base para conocer el perfil emprendedor de los estudiantes.',
                'fecha_publicacion' => now()->toDateString(),
            ]
        );

        if ($cuestionario->preguntas()->count() > 0) {
            return;
        }

        $preguntas = [
            [
                'enunciado' => '¿Cuál es el principal objetivo de tu emprendimiento?',
                'respuestas' => [
                    ['texto' => 'Validar una idea de negocio', 'es_correcta' => true],
                    ['texto' => 'Comprar equipo de oficina', 'es_correcta' => false],
                    ['texto' => 'Cambiar de carrera', 'es_correcta' => false],
                    ['texto' => 'Reducir horas de estudio', 'es_correcta' => false],
                ],
            ],
            [
                'enunciado' => '¿Qué elemento describe mejor a tu segmento de clientes?',
                'respuestas' => [
                    ['texto' => 'Un grupo con una necesidad específica', 'es_correcta' => true],
                    ['texto' => 'Personas al azar sin perfil', 'es_correcta' => false],
                    ['texto' => 'Solo familiares cercanos', 'es_correcta' => false],
                    ['texto' => 'Cualquier persona sin distinción', 'es_correcta' => false],
                ],
            ],
            [
                'enunciado' => '¿Qué valida mejor una propuesta de valor?',
                'respuestas' => [
                    ['texto' => 'Que resuelve un problema real del cliente', 'es_correcta' => true],
                    ['texto' => 'Que tenga muchos colores', 'es_correcta' => false],
                    ['texto' => 'Que sea difícil de explicar', 'es_correcta' => false],
                    ['texto' => 'Que copie a la competencia', 'es_correcta' => false],
                ],
            ],
        ];

        foreach ($preguntas as $i => $p) {
            $pregunta = $cuestionario->preguntas()->create([
                'enunciado' => $p['enunciado'],
                'orden' => $i + 1,
            ]);
            foreach ($p['respuestas'] as $r) {
                $pregunta->respuestas()->create($r);
            }
        }
    }
}
