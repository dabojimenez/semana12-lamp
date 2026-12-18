<?php

namespace Tests\Feature;

use App\Models\Cuestionario;
use App\Models\Intento;
use App\Models\IntentoRespuesta;
use App\Models\Pregunta;
use App\Models\Respuesta;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EnvioEncuestaTest extends TestCase
{
    use RefreshDatabase;

    private function crearCuestionarioPublicado(): array
    {
        $cuestionario = Cuestionario::create([
            'titulo' => 'Cuestionario Demo',
            'descripcion' => 'Demo',
            'fecha_publicacion' => now()->toDateString(),
        ]);

        $p1 = $cuestionario->preguntas()->create(['enunciado' => 'Pregunta 1', 'orden' => 1]);
        $p1r1 = $p1->respuestas()->create(['texto' => 'Correcta 1', 'es_correcta' => true]);
        $p1r2 = $p1->respuestas()->create(['texto' => 'Incorrecta 1', 'es_correcta' => false]);

        $p2 = $cuestionario->preguntas()->create(['enunciado' => 'Pregunta 2', 'orden' => 2]);
        $p2r1 = $p2->respuestas()->create(['texto' => 'Incorrecta 2', 'es_correcta' => false]);
        $p2r2 = $p2->respuestas()->create(['texto' => 'Correcta 2', 'es_correcta' => true]);

        return [$cuestionario, $p1, $p1r1, $p1r2, $p2, $p2r1, $p2r2];
    }

    public function test_admin_puede_crear_cuestionario_con_preguntas_opcion_multiple(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $payload = [
            'titulo' => 'Emprendimiento',
            'descripcion' => 'Diagnostico',
            'fecha_publicacion' => '2026-12-17',
            'preguntas' => [
                [
                    'enunciado' => '¿Objetivo?',
                    'orden' => 1,
                    'respuestas' => [
                        ['texto' => 'Validar idea', 'es_correcta' => true],
                        ['texto' => 'No hacer nada', 'es_correcta' => false],
                        ['texto' => 'Adivinar', 'es_correcta' => false],
                        ['texto' => 'Copiar', 'es_correcta' => false],
                    ],
                ],
            ],
        ];

        $response = $this->postJson('/api/cuestionarios', $payload);

        $response->assertStatus(201)
            ->assertJsonPath('data.titulo', 'Emprendimiento')
            ->assertJsonCount(1, 'data.preguntas')
            ->assertJsonCount(4, 'data.preguntas.0.respuestas');

        $this->assertDatabaseHas('cuestionarios', ['titulo' => 'Emprendimiento']);
        $this->assertDatabaseHas('preguntas', ['enunciado' => '¿Objetivo?']);
        $this->assertDatabaseHas('respuestas', ['texto' => 'Validar idea', 'es_correcta' => true]);
    }

    public function test_envio_publico_guarda_intento_y_detalle_con_snapshot_en_transaccion(): void
    {
        [$cuestionario, $p1, $p1r1, , $p2, , $p2r2] = $this->crearCuestionarioPublicado();

        $payload = [
            'respuestas' => [
                ['pregunta_id' => $p1->id, 'respuesta_id' => $p1r1->id],
                ['pregunta_id' => $p2->id, 'respuesta_id' => $p2r2->id],
            ],
        ];

        $response = $this->postJson("/api/cuestionarios/{$cuestionario->id}/resolver", $payload);

        $response->assertStatus(200)
            ->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.correctas', 2)
            ->assertJsonPath('data.puntaje', 100)
            ->assertJsonPath('data.intentos_count', 1);

        $this->assertDatabaseCount('intentos', 1);
        $this->assertDatabaseCount('intento_respuestas', 2);

        $intento = Intento::first();
        $this->assertNotNull($intento);
        $this->assertSame($cuestionario->id, $intento->cuestionario_id);

        $this->assertDatabaseHas('intento_respuestas', [
            'intento_id' => $intento->id,
            'pregunta_id' => $p1->id,
            'texto_pregunta' => 'Pregunta 1',
            'respuesta_id' => $p1r1->id,
            'texto_respuesta' => 'Correcta 1',
            'es_correcta' => 1,
        ]);
    }

    public function test_rechaza_respuesta_que_no_pertenece_al_cuestionario(): void
    {
        [$cuestionario, $p1, $p1r1] = $this->crearCuestionarioPublicado();
        [$otro] = $this->crearCuestionarioPublicado();
        $respuestaAjena = $otro->preguntas->first()->respuestas->first();

        $payload = [
            'respuestas' => [
                ['pregunta_id' => $p1->id, 'respuesta_id' => $respuestaAjena->id],
                ['pregunta_id' => $cuestionario->preguntas[1]->id, 'respuesta_id' => $cuestionario->preguntas[1]->respuestas->first()->id],
            ],
        ];

        $response = $this->postJson("/api/cuestionarios/{$cuestionario->id}/resolver", $payload);

        $response->assertStatus(422);
        $this->assertDatabaseCount('intentos', 0);
        $this->assertDatabaseCount('intento_respuestas', 0);
    }

    public function test_rechaza_envio_a_cuestionario_no_publicado_para_publico(): void
    {
        $cuestionario = Cuestionario::create([
            'titulo' => 'Borrador',
            'descripcion' => null,
            'fecha_publicacion' => null,
        ]);
        $p = $cuestionario->preguntas()->create(['enunciado' => 'P1', 'orden' => 1]);
        $r = $p->respuestas()->create(['texto' => 'R1', 'es_correcta' => true]);

        $response = $this->postJson("/api/cuestionarios/{$cuestionario->id}/resolver", [
            'respuestas' => [
                ['pregunta_id' => $p->id, 'respuesta_id' => $r->id],
            ],
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseCount('intentos', 0);
    }

    public function test_rechaza_envio_incompleto(): void
    {
        [$cuestionario, $p1, $p1r1] = $this->crearCuestionarioPublicado();

        $response = $this->postJson("/api/cuestionarios/{$cuestionario->id}/resolver", [
            'respuestas' => [
                ['pregunta_id' => $p1->id, 'respuesta_id' => $p1r1->id],
            ],
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseCount('intentos', 0);
        $this->assertDatabaseCount('intento_respuestas', 0);
    }
}
