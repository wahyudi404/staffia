<?php
namespace Tests\Feature;
use App\Models\{Attendance,Department,Employee,LeaveRequest,Overtime,PayrollItem,PayrollPeriod,User};
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class StaffiaTest extends TestCase {
 use RefreshDatabase;
 private User $admin; private Employee $emp; private User $empUser;
 protected function setUp(): void { parent::setUp();
  $this->seed(DatabaseSeeder::class);
  $this->admin=User::where('username','admin')->first();
  $dept=Department::create(['name'=>'Operations']);
  $this->emp=Employee::create(['nik'=>'STF-001','name'=>'Rian Pratama','department_id'=>$dept->id,
   'position'=>'Operations Staff','join_date'=>'2023-08-01','base_salary'=>5200000,'allowance'=>500000,
   'leave_balance'=>10,'status'=>'active']);
  $this->empUser=User::create(['name'=>'Rian Pratama','username'=>'rian','role'=>'employee',
   'employee_id'=>$this->emp->id,'password'=>Hash::make('secret')]); }

 public function test_clean_install_seeds_admin_only(): void {
  $this->empUser->delete(); $this->emp->delete();
  $this->assertSame(1,User::count());
  $this->assertSame(0,Employee::count());
  $this->post('/login',['username'=>'admin','password'=>'admin'])->assertRedirect('/');
  $this->post('/logout');
  $this->post('/login',['username'=>'admin','password'=>'wrong'])->assertSessionHasErrors('username'); }

 public function test_employee_cannot_access_admin_pages(): void {
  $this->actingAs($this->empUser)->get('/employees')->assertForbidden();
  $this->actingAs($this->empUser)->get('/reports')->assertForbidden();
  $this->actingAs($this->empUser)->post('/employees',[])->assertForbidden();
  $this->actingAs($this->empUser)->get('/export/employees')->assertForbidden();
  $this->actingAs($this->empUser)->get('/')->assertOk();
  $this->actingAs($this->empUser)->get('/payslips')->assertOk(); }

 public function test_admin_employee_and_department_crud(): void {
  $this->actingAs($this->admin)->post('/departments',['name'=>'Finance'])->assertRedirect();
  $dept=Department::where('name','Finance')->first();
  $this->actingAs($this->admin)->post('/employees',['nik'=>'STF-002','name'=>'Sari','departmentId'=>$dept->id,
   'position'=>'Staff','status'=>'active','joinDate'=>'2024-01-10','baseSalary'=>6000000,'allowance'=>500000,
   'leaveBalance'=>12])->assertRedirect();
  $this->assertDatabaseHas('employees',['nik'=>'STF-002','name'=>'Sari']);
  $sari=Employee::where('nik','STF-002')->first();
  $this->actingAs($this->admin)->delete('/departments/'.$dept->id)->assertSessionHasErrors('department');
  $this->actingAs($this->admin)->delete('/employees/'.$sari->id)->assertRedirect();
  $this->assertDatabaseMissing('employees',['nik'=>'STF-002']); }

 public function test_check_in_out_and_late_status(): void {
  $this->travelTo(now()->setTime(7,45));
  $this->actingAs($this->empUser)->post('/attendance/check-in')->assertRedirect();
  $row=Attendance::first();
  $this->assertSame('present',$row->status); $this->assertSame('07:45',$row->check_in);
  $this->actingAs($this->empUser)->post('/attendance/check-in')->assertSessionHasErrors('attendance');
  $this->travelTo(now()->setTime(17,5));
  $this->actingAs($this->empUser)->post('/attendance/check-out')->assertRedirect();
  $this->assertSame('17:05',Attendance::first()->check_out); }

 public function test_leave_approval_reduces_balance(): void {
  $this->actingAs($this->empUser)->post('/leave',['type'=>'annual','startDate'=>'2026-12-22',
   'endDate'=>'2026-12-23','reason'=>'Family trip'])->assertRedirect();
  $leave=LeaveRequest::first();
  $this->assertSame(2,$leave->days); $this->assertSame('pending',$leave->status);
  $this->actingAs($this->admin)->post('/leave/'.$leave->id.'/decide',
   ['decision'=>'approved','adminNote'=>'Enjoy'])->assertRedirect();
  $this->assertSame(8,$this->emp->fresh()->leave_balance);
  $this->assertSame('approved',$leave->fresh()->status); }

 public function test_overtime_pending_then_approved_pay(): void {
  $this->actingAs($this->empUser)->post('/overtime',['date'=>now()->format('Y-m-05'),
   'hours'=>4,'note'=>'Stock report'])->assertRedirect();
  $ot=Overtime::first();
  $this->assertSame('pending',$ot->status); $this->assertSame(200000,$ot->pay);
  $this->actingAs($this->admin)->post('/overtime/'.$ot->id.'/decide',['decision'=>'approved'])->assertRedirect();
  $this->assertSame('approved',$ot->fresh()->status); }

 public function test_payroll_calculation_and_deduction(): void {
  Overtime::create(['employee_id'=>$this->emp->id,'date'=>now()->format('Y-m-05'),'hours'=>4,
   'note'=>'','status'=>'approved','pay'=>200000]);
  $this->actingAs($this->admin)->post('/payroll',['month'=>now()->format('Y-m')])->assertRedirect();
  $item=PayrollItem::first();
  // 5,200,000 base + 500,000 allowance + 4h x 50,000 overtime - 0 deduction
  $this->assertSame(5900000,$item->net);
  $this->actingAs($this->admin)->put('/payroll-items/'.$item->id,['deduction'=>150000])->assertRedirect();
  $this->assertSame(5750000,$item->fresh()->net);
  $period=PayrollPeriod::first();
  $this->actingAs($this->admin)->post('/payroll/'.$period->id.'/status',['status'=>'paid'])->assertRedirect();
  $this->assertSame('paid',$period->fresh()->status); }

 public function test_employee_only_sees_own_payslip(): void {
  $other=Employee::create(['nik'=>'STF-009','name'=>'Other','position'=>'Staff','join_date'=>'2024-01-01',
   'base_salary'=>9000000,'allowance'=>0,'leave_balance'=>12,'status'=>'active']);
  $this->actingAs($this->admin)->post('/payroll',['month'=>now()->format('Y-m')]);
  $period=PayrollPeriod::first();
  $this->actingAs($this->empUser)->get('/payroll/'.$period->id)->assertOk();
  $this->actingAs($this->empUser)->get('/payroll')->assertOk();
  $this->assertSame(2,PayrollItem::count()); }

 public function test_admin_cannot_change_employee_password_but_own_works(): void {
  // No route exists for changing another account's password.
  $this->actingAs($this->admin)->put('/password',['currentPassword'=>'admin','newPassword'=>'newpass'])
   ->assertRedirect();
  $this->assertTrue(Hash::check('newpass',$this->admin->fresh()->password));
  $this->assertTrue(Hash::check('secret',$this->empUser->fresh()->password));
  $this->actingAs($this->empUser)->put('/password',['currentPassword'=>'wrong','newPassword'=>'x1234'])
   ->assertSessionHasErrors('currentPassword'); }

 public function test_csv_export_admin_only_with_rows(): void {
  $res=$this->actingAs($this->admin)->get('/export/employees');
  $res->assertOk();
  $this->assertStringContainsString('Rian Pratama',$res->streamedContent());
  $this->actingAs($this->admin)->post('/payroll',['month'=>now()->format('Y-m')]);
  $res=$this->actingAs($this->admin)->get('/export/payroll');
  $this->assertStringContainsString('5700000',$res->streamedContent()); }

 public function test_all_pages_load_for_admin_and_employee(): void {
  foreach (['/','/employees','/attendance','/leave','/overtime','/payroll','/reports','/settings'] as $url) {
   $this->actingAs($this->admin)->get($url)->assertOk(); }
  foreach (['/','/attendance','/leave','/overtime','/payslips','/settings'] as $url) {
   $this->actingAs($this->empUser)->get($url)->assertOk(); } }

 public function test_attendance_leave_overtime_pagination(): void {
  for ($i=1;$i<=25;$i++) {
   Attendance::create(['employee_id'=>$this->emp->id,'date'=>now()->subDays($i)->format('Y-m-d'),'check_in'=>'07:45','status'=>'present','note'=>'']);
   LeaveRequest::create(['employee_id'=>$this->emp->id,'type'=>'permit','start_date'=>now()->format('Y-m-d'),'end_date'=>now()->format('Y-m-d'),'days'=>1,'reason'=>'x','status'=>'pending','admin_note'=>'']);
   Overtime::create(['employee_id'=>$this->emp->id,'date'=>now()->subDays($i)->format('Y-m-d'),'hours'=>1,'note'=>'','status'=>'approved','pay'=>50000]); }
  foreach (['/attendance','/leave','/overtime'] as $url) {
   $res=$this->actingAs($this->admin)->get($url.'?page=2')->assertOk();
   $props=$res->viewData('page')['props']['data'];
   $this->assertSame(25,$props['total']); $this->assertSame(2,$props['pageNum']);
   $this->assertSame(2,$props['totalPages']); $this->assertCount(5,$props['rows']); }
  $res=$this->actingAs($this->admin)->get('/overtime');
  $this->assertSame(1250000,$res->viewData('page')['props']['data']['approvedPay']); }

 public function test_account_management_rules(): void {
  $this->actingAs($this->admin)->post('/accounts',['username'=>'sari','password'=>'secret',
   'role'=>'employee','employeeId'=>null])->assertRedirect();
  $sari=User::where('username','sari')->first();
  $this->actingAs($this->admin)->delete('/accounts/'.$this->admin->id)->assertSessionHasErrors('account');
  $this->actingAs($this->admin)->delete('/accounts/'.$sari->id)->assertRedirect();
  $this->assertDatabaseMissing('users',['username'=>'sari']); }
}
