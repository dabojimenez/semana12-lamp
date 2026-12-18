<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cuestionario extends Model
{
    protected $table = 'cuestionarios';

    protected $fillable = [
        'titulo',
        'descripcion',
        'fecha_publicacion',
    ];

    protected function casts(): array
    {
        return [
            'fecha_publicacion' => 'date',
        ];
    }

    public function preguntas(): HasMany
    {
        return $this->hasMany(Pregunta::class)->orderBy('orden');
    }

    public function intentos(): HasMany
    {
        return $this->hasMany(Intento::class);
    }
}
