<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class PayrollItem extends Model { protected $guarded=[]; protected $casts=['overtime_hours'=>'float']; public function period(){ return $this->belongsTo(PayrollPeriod::class,'payroll_period_id'); } public function employee(){ return $this->belongsTo(Employee::class); } }
