<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('intentos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cuestionario_id')->constrained('cuestionarios')->cascadeOnDelete();
            $table->unsignedInteger('total')->default(0);
            $table->unsignedInteger('correctas')->default(0);
            $table->unsignedTinyInteger('puntaje')->default(0);
            $table->timestamps();

            $table->index('cuestionario_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('intentos');
    }
};
