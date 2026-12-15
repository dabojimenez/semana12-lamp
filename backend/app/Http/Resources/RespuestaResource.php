<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RespuestaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $isOwner = $request->user() !== null;

        return [
            'id' => $this->id,
            'texto' => $this->texto,
            'es_correcta' => $this->when($isOwner, (bool) $this->es_correcta),
        ];
    }
}
