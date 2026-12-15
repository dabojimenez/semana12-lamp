<?php

use App\Http\Controllers\Api\CuestionarioController;
use App\Http\Controllers\Api\PreguntaController;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    return response()->json(['status' => 'ok']);
});

Route::apiResource('cuestionarios', CuestionarioController::class);
Route::post('cuestionarios/{cuestionario}/preguntas', [PreguntaController::class, 'store']);
Route::apiResource('preguntas', PreguntaController::class)->only(['show', 'update', 'destroy']);
