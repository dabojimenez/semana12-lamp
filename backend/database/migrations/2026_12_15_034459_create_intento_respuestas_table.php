<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('intento_respuestas', function (Blueprint $table) {
            $table->id();
            $table->foreignId('intento_id')->constrained('intentos')->cascadeOnDelete();
            $table->foreignId('pregunta_id')->constrained('preguntas')->restrictOnDelete();
            $table->text('texto_pregunta');
            $table->foreignId('respuesta_id')->nullable()->constrained('respuestas')->nullOnDelete();
            $table->string('texto_respuesta', 255)->nullable();
            $table->boolean('es_correcta')->default(false);
            $table->timestamps();

            $table->index('intento_id');
            $table->index('pregunta_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('intento_respuestas');
    }
};
