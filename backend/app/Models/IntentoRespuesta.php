<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IntentoRespuesta extends Model
{
    protected $table = 'intento_respuestas';

    protected $fillable = [
        'intento_id',
        'pregunta_id',
        'texto_pregunta',
        'respuesta_id',
        'texto_respuesta',
        'es_correcta',
    ];

    protected function casts(): array
    {
        return [
            'es_correcta' => 'boolean',
        ];
    }

    public function intento(): BelongsTo
    {
        return $this->belongsTo(Intento::class);
    }

    public function pregunta(): BelongsTo
    {
        return $this->belongsTo(Pregunta::class);
    }

    public function respuesta(): BelongsTo
    {
        return $this->belongsTo(Respuesta::class);
    }
}
