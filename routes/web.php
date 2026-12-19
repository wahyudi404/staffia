<?php
use App\Http\Controllers\AuthController;
use App\Http\Controllers\HrController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function(){
 Route::get('/login',[AuthController::class,'show'])->name('login');
 Route::post('/login',[AuthController::class,'login']);
});
Route::middleware('auth')->group(function(){
 Route::post('/logout',[AuthController::class,'logout']);
 Route::get('/',[HrController::class,'home']);
 Route::get('/employees',[HrController::class,'employees']);
 Route::post('/employees',[HrController::class,'saveEmployee']);
 Route::delete('/employees/{employee}',[HrController::class,'deleteEmployee']);
 Route::post('/departments',[HrController::class,'saveDepartment']);
 Route::delete('/departments/{department}',[HrController::class,'deleteDepartment']);
 Route::get('/attendance',[HrController::class,'attendance']);
 Route::post('/attendance/check-in',[HrController::class,'checkIn']);
 Route::post('/attendance/check-out',[HrController::class,'checkOut']);
 Route::post('/attendance',[HrController::class,'saveAttendance']);
 Route::delete('/attendance/{attendance}',[HrController::class,'deleteAttendance']);
 Route::get('/leave',[HrController::class,'leave']);
 Route::post('/leave',[HrController::class,'createLeave']);
 Route::post('/leave/{leave}/decide',[HrController::class,'decideLeave']);
 Route::get('/overtime',[HrController::class,'overtime']);
 Route::post('/overtime',[HrController::class,'saveOvertime']);
 Route::post('/overtime/{overtime}/decide',[HrController::class,'decideOvertime']);
 Route::delete('/overtime/{overtime}',[HrController::class,'deleteOvertime']);
 Route::get('/payroll',[HrController::class,'payroll']);
 Route::post('/payroll',[HrController::class,'createPayroll']);
 Route::get('/payroll/{period}',[HrController::class,'payrollDetail']);
 Route::post('/payroll/{period}/recalculate',[HrController::class,'recalcPayroll']);
 Route::post('/payroll/{period}/status',[HrController::class,'setPayrollStatus']);
 Route::delete('/payroll/{period}',[HrController::class,'deletePayroll']);
 Route::put('/payroll-items/{item}',[HrController::class,'updatePayrollItem']);
 Route::get('/payslips',[HrController::class,'payslips']);
 Route::get('/profile',[HrController::class,'profile']);
 Route::get('/reports',[HrController::class,'reports']);
 Route::get('/settings',[HrController::class,'settingsPage']);
 Route::put('/settings',[HrController::class,'updateSettings']);
 Route::post('/accounts',[HrController::class,'storeAccount']);
 Route::delete('/accounts/{user}',[HrController::class,'destroyAccount']);
 Route::put('/password',[HrController::class,'changePassword']);
 Route::get('/export/{kind}',[HrController::class,'exportCsv']);
});
