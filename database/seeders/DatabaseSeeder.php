<?php
namespace Database\Seeders;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
 public function run(): void
 {
  // Clean install: only the default admin account and company settings.
  User::updateOrCreate(['username'=>'admin'],[
   'name'=>'Admin','role'=>'admin','password'=>Hash::make('admin')]);
  Setting::put('company_name', Setting::get('company_name','PT Staffia Indonesia'));
  Setting::put('work_start_time', Setting::get('work_start_time','08:00'));
  Setting::put('overtime_rate', Setting::get('overtime_rate',50000));
  Setting::put('annual_leave_days', Setting::get('annual_leave_days',12));
 }
}
