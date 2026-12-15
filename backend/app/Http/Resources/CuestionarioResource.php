<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CuestionarioResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'titulo' => $this->titulo,
            'descripcion' => $this->descripcion,
            'fecha_publicacion' => $this->fecha_publicacion?->format('Y-m-d'),
            'preguntas_count' => $this->whenCounted('preguntas'),
            'preguntas' => PreguntaResource::collection($this->whenLoaded('preguntas')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
