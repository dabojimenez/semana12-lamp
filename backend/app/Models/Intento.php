<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Intento extends Model
{
    protected $table = 'intentos';

    protected $fillable = [
        'cuestionario_id',
        'total',
        'correctas',
        'puntaje',
    ];

    protected function casts(): array
    {
        return [
            'total' => 'integer',
            'correctas' => 'integer',
            'puntaje' => 'integer',
        ];
    }

    public function cuestionario(): BelongsTo
    {
        return $this->belongsTo(Cuestionario::class);
    }

    public function detalle(): HasMany
    {
        return $this->hasMany(IntentoRespuesta::class);
    }
}
