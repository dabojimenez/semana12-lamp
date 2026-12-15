<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PreguntaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'cuestionario_id' => $this->cuestionario_id,
            'enunciado' => $this->enunciado,
            'orden' => $this->orden,
            'respuestas' => RespuestaResource::collection($this->whenLoaded('respuestas')),
        ];
    }
}
