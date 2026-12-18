<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CuestionarioController;
use App\Http\Controllers\Api\PreguntaController;
use App\Http\Resources\PreguntaResource;
use App\Models\Cuestionario;
use App\Models\Pregunta;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);

    Route::post('/cuestionarios', [CuestionarioController::class, 'store']);
    Route::put('/cuestionarios/{cuestionario}', [CuestionarioController::class, 'update']);
    Route::delete('/cuestionarios/{cuestionario}', [CuestionarioController::class, 'destroy']);

    Route::post('/cuestionarios/{cuestionario}/preguntas', [PreguntaController::class, 'store']);
    Route::apiResource('preguntas', PreguntaController::class)->only(['show', 'update', 'destroy']);
});

Route::get('/cuestionarios', [CuestionarioController::class, 'index']);
Route::get('/cuestionarios/{cuestionario}', [CuestionarioController::class, 'show']);
Route::post('/cuestionarios/{cuestionario}/resolver', [CuestionarioController::class, 'resolver']);

// Alias de compatibilidad con el plan (Etapa 2): /api/preguntas y /api/envios
Route::get('/preguntas', function () {
    $preguntas = Pregunta::with('respuestas')->orderBy('id')->get();

    return PreguntaResource::collection($preguntas);
});

Route::post('/envios', function (Request $request, CuestionarioController $controller) {
    $data = $request->validate([
        'cuestionario_id' => ['required', 'integer', 'exists:cuestionarios,id'],
        'respuestas' => ['required', 'array'],
        'respuestas.*.pregunta_id' => ['required', 'integer', 'distinct'],
        'respuestas.*.respuesta_id' => ['required', 'integer'],
    ]);

    $cuestionario = Cuestionario::findOrFail($data['cuestionario_id']);
    $sub = Request::create('/', 'POST', ['respuestas' => $data['respuestas']]);
    $sub->setUserResolver(fn () => $request->user());

    return $controller->resolver($sub, $cuestionario);
});
