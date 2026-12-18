<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCuestionarioRequest;
use App\Http\Requests\UpdateCuestionarioRequest;
use App\Http\Resources\CuestionarioResource;
use App\Models\Cuestionario;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class CuestionarioController extends Controller
{
    private function authUser(Request $request)
    {
        return $request->user() ?? Auth::guard('sanctum')->user();
    }

    public function index(Request $request)
    {
        $query = Cuestionario::withCount(['preguntas', 'intentos'])->orderByDesc('id');

        if (! $this->authUser($request)) {
            $query->whereNotNull('fecha_publicacion');
        }

        return CuestionarioResource::collection($query->get());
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
        $cuestionario->loadCount(['preguntas', 'intentos']);

        return (new CuestionarioResource($cuestionario))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Cuestionario $cuestionario): CuestionarioResource|JsonResponse
    {
        if (! $this->authUser($request) && is_null($cuestionario->fecha_publicacion)) {
            return response()->json(['message' => 'No autorizado.'], 403);
        }

        $cuestionario->load('preguntas.respuestas')->loadCount(['preguntas', 'intentos']);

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

        $cuestionario->load('preguntas.respuestas')->loadCount(['preguntas', 'intentos']);

        return new CuestionarioResource($cuestionario);
    }

    public function destroy(Cuestionario $cuestionario): JsonResponse
    {
        $cuestionario->delete();

        return response()->json(null, 204);
    }

    public function resolver(Request $request, Cuestionario $cuestionario): JsonResponse
    {
        if (! $this->authUser($request) && is_null($cuestionario->fecha_publicacion)) {
            return response()->json(['message' => 'No autorizado.'], 403);
        }

        $data = $request->validate([
            'respuestas' => ['required', 'array'],
            'respuestas.*.pregunta_id' => ['required', 'integer', 'distinct'],
            'respuestas.*.respuesta_id' => ['required', 'integer'],
        ]);

        $cuestionario->load('preguntas.respuestas');

        $preguntas = $cuestionario->preguntas;
        $byPregunta = collect($data['respuestas'])->keyBy('pregunta_id');
        $preguntaIds = $preguntas->pluck('id');

        $invalidas = $byPregunta->keys()->filter(fn ($id) => ! $preguntaIds->contains($id));
        $respuestasInvalidas = collect($data['respuestas'])->filter(function ($r) use ($preguntas) {
            $p = $preguntas->firstWhere('id', $r['pregunta_id']);

            return ! $p || ! $p->respuestas->pluck('id')->contains($r['respuesta_id']);
        });

        if ($invalidas->isNotEmpty() || $respuestasInvalidas->isNotEmpty()) {
            return response()->json(['message' => 'Una o mas respuestas no pertenecen a este cuestionario.'], 422);
        }

        $faltantes = $preguntaIds->diff($byPregunta->keys());
        if ($faltantes->isNotEmpty()) {
            return response()->json(['message' => 'Debes responder todas las preguntas.'], 422);
        }

        $detalle = [];
        $correctas = 0;

        foreach ($preguntas as $pregunta) {
            $seleccion = $byPregunta->get($pregunta->id);
            $respuestaSeleccionadaId = $seleccion['respuesta_id'] ?? null;
            $respuestaCorrecta = $pregunta->respuestas->firstWhere('es_correcta', true);
            $respuestaSeleccionada = $pregunta->respuestas->firstWhere('id', $respuestaSeleccionadaId);
            $esCorrecta = $respuestaCorrecta && $respuestaSeleccionadaId === $respuestaCorrecta->id;

            if ($esCorrecta) {
                $correctas++;
            }

            $detalle[] = [
                'pregunta_id' => $pregunta->id,
                'enunciado' => $pregunta->enunciado,
                'texto_pregunta' => $pregunta->enunciado,
                'respuesta_seleccionada_id' => $respuestaSeleccionada?->id,
                'respuesta_seleccionada_texto' => $respuestaSeleccionada?->texto,
                'respuesta_correcta_id' => $respuestaCorrecta?->id,
                'respuesta_correcta_texto' => $respuestaCorrecta?->texto,
                'es_correcta' => $esCorrecta,
            ];
        }

        $total = $preguntas->count();
        $puntaje = $total > 0 ? (int) round(($correctas / $total) * 100) : 0;

        $intento = DB::transaction(function () use ($cuestionario, $total, $correctas, $puntaje, $detalle) {
            $intento = $cuestionario->intentos()->create([
                'total' => $total,
                'correctas' => $correctas,
                'puntaje' => $puntaje,
            ]);

            foreach ($detalle as $row) {
                $intento->detalle()->create([
                    'pregunta_id' => $row['pregunta_id'],
                    'texto_pregunta' => $row['texto_pregunta'],
                    'respuesta_id' => $row['respuesta_seleccionada_id'],
                    'texto_respuesta' => $row['respuesta_seleccionada_texto'],
                    'es_correcta' => $row['es_correcta'],
                ]);
            }

            return $intento;
        });

        $intentosCount = $cuestionario->intentos()->count();

        return response()->json([
            'data' => [
                'intento_id' => $intento->id,
                'cuestionario_id' => $cuestionario->id,
                'total' => $total,
                'correctas' => $correctas,
                'puntaje' => $puntaje,
                'intentos_count' => $intentosCount,
                'detalle' => $detalle,
            ],
        ]);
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
