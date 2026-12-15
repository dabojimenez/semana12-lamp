<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CuestionarioController;
use App\Http\Controllers\Api\PreguntaController;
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
