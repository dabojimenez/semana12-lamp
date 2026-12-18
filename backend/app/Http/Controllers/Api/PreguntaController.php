<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StorePreguntaRequest;
use App\Http\Requests\UpdatePreguntaRequest;
use App\Http\Resources\PreguntaResource;
use App\Models\Cuestionario;
use App\Models\Pregunta;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class PreguntaController extends Controller
{
    public function store(StorePreguntaRequest $request, Cuestionario $cuestionario): JsonResponse
    {
        $data = $request->validated();

        $pregunta = DB::transaction(function () use ($cuestionario, $data) {
            $pregunta = $cuestionario->preguntas()->create([
                'enunciado' => $data['enunciado'],
                'orden' => $data['orden'] ?? 0,
            ]);

            foreach ($data['respuestas'] as $respuestaData) {
                $pregunta->respuestas()->create([
                    'texto' => $respuestaData['texto'],
                    'es_correcta' => (bool) $respuestaData['es_correcta'],
                ]);
            }

            return $pregunta;
        });

        $pregunta->load('respuestas');

        return (new PreguntaResource($pregunta))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Pregunta $pregunta): PreguntaResource
    {
        $pregunta->load('respuestas');

        return new PreguntaResource($pregunta);
    }

    public function update(UpdatePreguntaRequest $request, Pregunta $pregunta): PreguntaResource
    {
        $data = $request->validated();

        DB::transaction(function () use ($pregunta, $data) {
            $pregunta->fill([
                'enunciado' => $data['enunciado'] ?? $pregunta->enunciado,
                'orden' => array_key_exists('orden', $data) ? $data['orden'] : $pregunta->orden,
            ]);
            $pregunta->save();

            if (array_key_exists('respuestas', $data)) {
                $pregunta->respuestas()->delete();
                foreach ($data['respuestas'] as $respuestaData) {
                    $pregunta->respuestas()->create([
                        'texto' => $respuestaData['texto'],
                        'es_correcta' => (bool) $respuestaData['es_correcta'],
                    ]);
                }
            }
        });

        $pregunta->load('respuestas');

        return new PreguntaResource($pregunta);
    }

    public function destroy(Pregunta $pregunta): JsonResponse
    {
        $pregunta->delete();

        return response()->json(null, 204);
    }
}
