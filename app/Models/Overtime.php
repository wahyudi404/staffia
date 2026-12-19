<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Overtime extends Model { protected $guarded=[]; protected $casts=['date'=>'date:Y-m-d','hours'=>'float']; public function employee(){ return $this->belongsTo(Employee::class); } }
