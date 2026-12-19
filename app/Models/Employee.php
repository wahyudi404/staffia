<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Employee extends Model { protected $guarded=[]; protected $casts=['join_date'=>'date:Y-m-d']; public function department(){ return $this->belongsTo(Department::class); } public function user(){ return $this->hasOne(User::class); } }
