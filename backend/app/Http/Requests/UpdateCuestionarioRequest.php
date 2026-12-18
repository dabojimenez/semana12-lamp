<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdateCuestionarioRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'titulo' => ['sometimes', 'required', 'string', 'max:255'],
            'descripcion' => ['nullable', 'string'],
            'fecha_publicacion' => ['nullable', 'date'],
            'preguntas' => ['nullable', 'array'],
            'preguntas.*.enunciado' => ['required_with:preguntas', 'string'],
            'preguntas.*.orden' => ['nullable', 'integer', 'min:0'],
            'preguntas.*.respuestas' => ['required_with:preguntas', 'array', 'size:4'],
            'preguntas.*.respuestas.*.texto' => ['required', 'string', 'max:255'],
            'preguntas.*.respuestas.*.es_correcta' => ['required', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $preguntas = $this->input('preguntas');
            if (! is_array($preguntas)) {
                return;
            }
            foreach ($preguntas as $i => $pregunta) {
                $respuestas = is_array($pregunta) ? ($pregunta['respuestas'] ?? []) : [];
                $correctas = collect($respuestas)->filter(function ($r) {
                    return filter_var(is_array($r) ? ($r['es_correcta'] ?? false) : false, FILTER_VALIDATE_BOOLEAN);
                })->count();
                if (count($respuestas) !== 4) {
                    $validator->errors()->add("preguntas.$i.respuestas", 'Cada pregunta debe tener exactamente 4 respuestas.');
                }
                if ($correctas !== 1) {
                    $validator->errors()->add("preguntas.$i.respuestas", 'Cada pregunta debe tener exactamente 1 respuesta correcta.');
                }
            }
        });
    }
}
