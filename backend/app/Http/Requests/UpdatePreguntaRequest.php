<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdatePreguntaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'enunciado' => ['sometimes', 'required', 'string'],
            'orden' => ['nullable', 'integer', 'min:0'],
            'respuestas' => ['sometimes', 'required', 'array', 'size:4'],
            'respuestas.*.texto' => ['required_with:respuestas', 'string', 'max:255'],
            'respuestas.*.es_correcta' => ['required_with:respuestas', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $respuestas = $this->input('respuestas');
            if (! is_array($respuestas)) {
                return;
            }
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
