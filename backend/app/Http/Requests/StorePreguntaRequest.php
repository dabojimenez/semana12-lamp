<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StorePreguntaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enunciado' => ['required', 'string'],
            'orden' => ['nullable', 'integer', 'min:0'],
            'respuestas' => ['required', 'array', 'size:4'],
            'respuestas.*.texto' => ['required', 'string', 'max:255'],
            'respuestas.*.es_correcta' => ['required', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $respuestas = $this->input('respuestas', []);
            $correctas = collect($respuestas)->filter(function ($r) {
                return filter_var(is_array($r) ? ($r['es_correcta'] ?? false) : false, FILTER_VALIDATE_BOOLEAN);
            })->count();
            if (count($respuestas) !== 4) {
                $validator->errors()->add('respuestas', 'Cada pregunta debe tener exactamente 4 respuestas.');
            }
            if ($correctas !== 1) {
                $validator->errors()->add('respuestas', 'Cada pregunta debe tener exactamente 1 respuesta correcta.');
            }
        });
    }
}
