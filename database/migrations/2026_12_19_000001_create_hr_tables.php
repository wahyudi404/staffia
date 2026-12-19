<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
 public function up(): void {
  Schema::table('users', function (Blueprint $t) {
   $t->string('username')->nullable()->unique();
   $t->string('role')->default('employee');
  });
  Schema::create('departments', function (Blueprint $t) {
   $t->id(); $t->string('name'); $t->timestamps();
  });
  Schema::create('employees', function (Blueprint $t) {
   $t->id(); $t->string('nik')->unique(); $t->string('name');
   $t->foreignId('department_id')->nullable()->constrained()->nullOnDelete();
   $t->string('position')->default('');
   $t->date('join_date')->nullable();
   $t->bigInteger('base_salary')->default(0);
   $t->bigInteger('allowance')->default(0);
   $t->integer('leave_balance')->default(12);
   $t->string('status')->default('active');
   $t->timestamps();
  });
  Schema::table('users', function (Blueprint $t) {
   $t->foreignId('employee_id')->nullable()->constrained()->nullOnDelete();
  });
  Schema::create('attendances', function (Blueprint $t) {
   $t->id(); $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
   $t->date('date'); $t->string('check_in')->nullable(); $t->string('check_out')->nullable();
   $t->string('status')->default('present'); $t->string('note')->default('');
   $t->timestamps(); $t->unique(['employee_id','date']);
  });
  Schema::create('leave_requests', function (Blueprint $t) {
   $t->id(); $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
   $t->string('type')->default('annual');
   $t->date('start_date'); $t->date('end_date'); $t->integer('days')->default(1);
   $t->string('reason')->default(''); $t->string('status')->default('pending');
   $t->string('admin_note')->default(''); $t->timestamps();
  });
  Schema::create('overtimes', function (Blueprint $t) {
   $t->id(); $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
   $t->date('date'); $t->decimal('hours',6,2)->default(0);
   $t->string('note')->default(''); $t->string('status')->default('pending');
   $t->bigInteger('pay')->default(0); $t->timestamps();
  });
  Schema::create('payroll_periods', function (Blueprint $t) {
   $t->id(); $t->string('month')->unique(); $t->string('status')->default('draft');
   $t->timestamps();
  });
  Schema::create('payroll_items', function (Blueprint $t) {
   $t->id(); $t->foreignId('payroll_period_id')->constrained()->cascadeOnDelete();
   $t->foreignId('employee_id')->constrained()->cascadeOnDelete();
   $t->bigInteger('base_salary')->default(0); $t->bigInteger('allowance')->default(0);
   $t->decimal('overtime_hours',6,2)->default(0); $t->bigInteger('overtime_pay')->default(0);
   $t->bigInteger('deduction')->default(0); $t->bigInteger('net')->default(0);
   $t->timestamps(); $t->unique(['payroll_period_id','employee_id']);
  });
  Schema::create('settings', function (Blueprint $t) {
   $t->id(); $t->string('key')->unique(); $t->text('value')->nullable(); $t->timestamps();
  });
 }
 public function down(): void {
  Schema::dropIfExists('settings'); Schema::dropIfExists('payroll_items');
  Schema::dropIfExists('payroll_periods'); Schema::dropIfExists('overtimes');
  Schema::dropIfExists('leave_requests'); Schema::dropIfExists('attendances');
  Schema::table('users', function (Blueprint $t) { $t->dropConstrainedForeignId('employee_id'); $t->dropColumn(['username','role']); });
  Schema::dropIfExists('employees'); Schema::dropIfExists('departments');
 }
};
