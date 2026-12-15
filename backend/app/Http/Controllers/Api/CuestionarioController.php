<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCuestionarioRequest;
use App\Http\Requests\UpdateCuestionarioRequest;
use App\Http\Resources\CuestionarioResource;
use App\Models\Cuestionario;
use App\Models\Pregunta;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class CuestionarioController extends Controller
{
    public function index()
    {
        $cuestionarios = Cuestionario::withCount('preguntas')->orderByDesc('id')->get();

        return CuestionarioResource::collection($cuestionarios);
    }

    public function store(StoreCuestionarioRequest $request): JsonResponse
    {
        $data = $request->validated();

        $cuestionario = DB::transaction(function () use ($data) {
            $cuestionario = Cuestionario::create([
                'titulo' => $data['titulo'],
                'descripcion' => $data['descripcion'] ?? null,
                'fecha_publicacion' => $data['fecha_publicacion'] ?? null,
            ]);

            $this->syncPreguntas($cuestionario, $data['preguntas'] ?? []);

            return $cuestionario;
        });

        $cuestionario->load('preguntas.respuestas');
        $cuestionario->loadCount('preguntas');

        return (new CuestionarioResource($cuestionario))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Cuestionario $cuestionario): CuestionarioResource
    {
        $cuestionario->load('preguntas.respuestas')->loadCount('preguntas');

        return new CuestionarioResource($cuestionario);
    }

    public function update(UpdateCuestionarioRequest $request, Cuestionario $cuestionario): CuestionarioResource
    {
        $data = $request->validated();

        DB::transaction(function () use ($cuestionario, $data) {
            $cuestionario->fill([
                'titulo' => $data['titulo'] ?? $cuestionario->titulo,
                'descripcion' => array_key_exists('descripcion', $data) ? $data['descripcion'] : $cuestionario->descripcion,
                'fecha_publicacion' => array_key_exists('fecha_publicacion', $data) ? $data['fecha_publicacion'] : $cuestionario->fecha_publicacion,
            ]);
            $cuestionario->save();

            if (array_key_exists('preguntas', $data)) {
                $cuestionario->preguntas()->delete();
                $this->syncPreguntas($cuestionario, $data['preguntas'] ?? []);
            }
        });

        $cuestionario->load('preguntas.respuestas')->loadCount('preguntas');

        return new CuestionarioResource($cuestionario);
    }

    public function destroy(Cuestionario $cuestionario): JsonResponse
    {
        $cuestionario->delete();

        return response()->json(null, 204);
    }

    private function syncPreguntas(Cuestionario $cuestionario, array $preguntas): void
    {
        foreach ($preguntas as $index => $preguntaData) {
            $pregunta = $cuestionario->preguntas()->create([
                'enunciado' => $preguntaData['enunciado'],
                'orden' => $preguntaData['orden'] ?? $index,
            ]);

            foreach ($preguntaData['respuestas'] as $respuestaData) {
                $pregunta->respuestas()->create([
                    'texto' => $respuestaData['texto'],
                    'es_correcta' => (bool) $respuestaData['es_correcta'],
                ]);
            }
        }
    }
}
