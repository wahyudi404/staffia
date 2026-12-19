<?php
namespace App\Http\Controllers;
use App\Models\{Attendance,Department,Employee,LeaveRequest,Overtime,PayrollItem,PayrollPeriod,Setting,User};
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class HrController extends Controller {
 private function settings(): array { return [
  'companyName'=>Setting::get('company_name','PT Staffia Indonesia'),
  'workStartTime'=>Setting::get('work_start_time','08:00'),
  'overtimeRate'=>(int)Setting::get('overtime_rate',50000),
  'annualLeaveDays'=>(int)Setting::get('annual_leave_days',12)]; }
 private function shared(Request $r): array { $u=$r->user(); return [
  'user'=>['id'=>$u->id,'username'=>$u->username,'name'=>$u->name,'role'=>$u->role,
   'employeeId'=>$u->employee_id,'employeeName'=>$u->employee?->name],
  'settings'=>$this->settings(),
  'pending'=>$u->isAdmin()
   ? ['leave'=>LeaveRequest::where('status','pending')->count(),
      'overtime'=>Overtime::where('status','pending')->count()]
   : ['leave'=>LeaveRequest::where('status','pending')->where('employee_id',$u->employee_id??0)->count(),
      'overtime'=>Overtime::where('status','pending')->where('employee_id',$u->employee_id??0)->count()],
  'flash'=>session('flash')]; }
 private function page(Request $r,string $page,array $data=[]){
  return Inertia::render('App', array_merge($this->shared($r),['page'=>$page,'data'=>$data])); }
 private function admin(Request $r): void { abort_unless($r->user()->isAdmin(),403); }
 private function ownId(Request $r): ?int { return $r->user()->employee_id; }
 private function empArray(Employee $e): array { return ['id'=>$e->id,'nik'=>$e->nik,'name'=>$e->name,
  'departmentId'=>$e->department_id,'departmentName'=>$e->department?->name,'position'=>$e->position,
  'joinDate'=>$e->join_date?->format('Y-m-d'),'baseSalary'=>$e->base_salary,'allowance'=>$e->allowance,
  'leaveBalance'=>$e->leave_balance,'status'=>$e->status]; }
 private function attArray(Attendance $a): array { return ['id'=>$a->id,'employeeId'=>$a->employee_id,
  'employeeName'=>$a->employee?->name,'departmentName'=>$a->employee?->department?->name,
  'date'=>$a->date->format('Y-m-d'),'checkIn'=>$a->check_in,'checkOut'=>$a->check_out,
  'status'=>$a->status,'note'=>$a->note]; }
 private function leaveArray(LeaveRequest $l): array { return ['id'=>$l->id,'employeeId'=>$l->employee_id,
  'employeeName'=>$l->employee?->name,'departmentName'=>$l->employee?->department?->name,'type'=>$l->type,
  'startDate'=>$l->start_date->format('Y-m-d'),'endDate'=>$l->end_date->format('Y-m-d'),'days'=>$l->days,
  'reason'=>$l->reason,'status'=>$l->status,'adminNote'=>$l->admin_note]; }
 private function otArray(Overtime $o): array { return ['id'=>$o->id,'employeeId'=>$o->employee_id,
  'employeeName'=>$o->employee?->name,'departmentName'=>$o->employee?->department?->name,
  'date'=>$o->date->format('Y-m-d'),'hours'=>(float)$o->hours,'note'=>$o->note,'status'=>$o->status,'pay'=>$o->pay]; }
 private function periodArray(PayrollPeriod $p, ?int $ownId=null): array {
  $items=$p->items; $mine=$ownId? $items->firstWhere('employee_id',$ownId):null;
  return ['id'=>$p->id,'month'=>$p->month,'monthLabel'=>Carbon::createFromFormat('Y-m',$p->month)->translatedFormat('F Y'),
   'status'=>$p->status,'itemCount'=>$items->count(),'totalNet'=>$items->sum('net'),'myNet'=>$mine?->net]; }
 private function itemArray(PayrollItem $i): array { return ['id'=>$i->id,'periodId'=>$i->payroll_period_id,
  'employeeId'=>$i->employee_id,'employeeName'=>$i->employee?->name,'nik'=>$i->employee?->nik,
  'departmentName'=>$i->employee?->department?->name,'position'=>$i->employee?->position,
  'baseSalary'=>$i->base_salary,'allowance'=>$i->allowance,'overtimeHours'=>(float)$i->overtime_hours,
  'overtimePay'=>$i->overtime_pay,'deduction'=>$i->deduction,'net'=>$i->net]; }
 private function employeesList(): array {
  return Employee::with('department')->orderBy('name')->get()->map(fn($e)=>$this->empArray($e))->all(); }
 private function departmentsList(): array {
  return Department::withCount('employees')->orderBy('id')->get()
   ->map(fn($d)=>['id'=>$d->id,'name'=>$d->name,'employeeCount'=>$d->employees_count])->all(); }

 public function home(Request $r){
  if(!$r->user()->isAdmin()) return $this->myHome($r);
  $today=now()->toDateString(); $month=now()->format('Y-m');
  $period=PayrollPeriod::with('items')->where('month',$month)->first();
  $chart=[]; for($i=6;$i>=0;$i--){ $d=now()->subDays($i); $rows=Attendance::where('date',$d->toDateString())->get();
   $chart[]=['date'=>$d->toDateString(),'label'=>$d->translatedFormat('D'),
    'present'=>$rows->where('status','present')->count(),'late'=>$rows->where('status','late')->count(),
    'other'=>$rows->whereNotIn('status',['present','late'])->count()]; }
  return $this->page($r,'dashboard',[
   'totalActive'=>Employee::where('status','active')->count(),
   'presentToday'=>Attendance::where('date',$today)->whereIn('status',['present','late'])->count(),
   'lateToday'=>Attendance::where('date',$today)->where('status','late')->count(),
   'pendingLeave'=>LeaveRequest::where('status','pending')->count(),
   'pendingOvertime'=>Overtime::where('status','pending')->count(),
   'payrollTotal'=>$period? $period->items->sum('net'):0,
   'payrollStatus'=>$period?->status,'payrollMonthLabel'=>now()->translatedFormat('F Y'),
   'chart'=>$chart,
   'byDepartment'=>Department::withCount(['employees'=>fn($q)=>$q->where('status','active')])
     ->orderBy('id')->get()->map(fn($d)=>['name'=>$d->name,'count'=>$d->employees_count])->all(),
   'recentLeave'=>LeaveRequest::with('employee.department')->latest('id')->limit(5)->get()->map(fn($l)=>$this->leaveArray($l))->all(),
   'recentAttendance'=>Attendance::with('employee.department')->latest('id')->limit(8)->get()->map(fn($a)=>$this->attArray($a))->all(),
  ]); }
 private function myHome(Request $r){
  $own=$this->ownId($r); $emp=$own? Employee::with('department')->find($own):null;
  $today=$own? Attendance::with('employee.department')->where('employee_id',$own)->where('date',now()->toDateString())->first():null;
  $monthRows=$own? Attendance::where('employee_id',$own)->where('date','like',now()->format('Y-m').'%')->get():collect();
  $latest=$own? PayrollItem::with(['employee.department','period'])->where('employee_id',$own)
    ->orderByDesc('payroll_period_id')->first():null;
  return $this->page($r,'myhome',[
   'profile'=>$emp? $this->empArray($emp):null,
   'today'=>$today? $this->attArray($today):null,
   'monthRecap'=>['present'=>$monthRows->where('status','present')->count(),
    'late'=>$monthRows->where('status','late')->count(),
    'leave'=>$monthRows->where('status','leave')->count(),
    'permit'=>$monthRows->where('status','permit')->count(),
    'sick'=>$monthRows->where('status','sick')->count(),
    'absent'=>$monthRows->where('status','absent')->count()],
   'latestPayslip'=>$latest? array_merge($this->itemArray($latest),
    ['monthLabel'=>Carbon::createFromFormat('Y-m',$latest->period->month)->translatedFormat('F Y'),
     'status'=>$latest->period->status]):null,
   'pendingLeave'=>$own? LeaveRequest::where('employee_id',$own)->where('status','pending')->count():0,
   'pendingOvertime'=>$own? Overtime::where('employee_id',$own)->where('status','pending')->count():0,
  ]); }

 public function employees(Request $r){ $this->admin($r);
  $q=Employee::with('department');
  if($s=$r->query('search')) $q->where(fn($w)=>$w->where('name','like',"%$s%")->orWhere('nik','like',"%$s%")->orWhere('position','like',"%$s%"));
  if($r->query('departmentId')) $q->where('department_id',$r->query('departmentId'));
  if($r->query('status')) $q->where('status',$r->query('status'));
  $p=$q->orderBy('name')->paginate(20)->withQueryString();
  return $this->page($r,'employees',['employees'=>collect($p->items())->map(fn($e)=>$this->empArray($e))->all(),
   'departments'=>$this->departmentsList(),'total'=>$p->total(),'pageNum'=>$p->currentPage(),'totalPages'=>$p->lastPage(),
   'filters'=>['search'=>$r->query('search',''),'departmentId'=>$r->query('departmentId',''),'status'=>$r->query('status','')]]); }
 public function saveEmployee(Request $r){ $this->admin($r);
  $d=$r->validate(['id'=>'nullable|integer','nik'=>'required|string|max:40','name'=>'required|string|max:100',
   'departmentId'=>'nullable|integer|exists:departments,id','position'=>'required|string|max:100',
   'status'=>'required|in:active,inactive','joinDate'=>'required|date','baseSalary'=>'required|integer|min:0',
   'allowance'=>'required|integer|min:0','leaveBalance'=>'required|integer|min:0|max:365']);
  $attrs=['nik'=>$d['nik'],'name'=>$d['name'],'department_id'=>$d['departmentId']??null,'position'=>$d['position'],
   'status'=>$d['status'],'join_date'=>$d['joinDate'],'base_salary'=>$d['baseSalary'],'allowance'=>$d['allowance'],
   'leave_balance'=>$d['leaveBalance']];
  if(!empty($d['id'])) Employee::findOrFail($d['id'])->update($attrs); else Employee::create($attrs);
  return back()->with('flash','Employee saved.'); }
 public function deleteEmployee(Request $r,Employee $employee){ $this->admin($r);
  User::where('employee_id',$employee->id)->delete(); $employee->delete();
  return back()->with('flash','Employee deleted.'); }
 public function saveDepartment(Request $r){ $this->admin($r);
  $d=$r->validate(['id'=>'nullable|integer','name'=>'required|string|max:100']);
  if(!empty($d['id'])) Department::findOrFail($d['id'])->update(['name'=>$d['name']]);
  else Department::create(['name'=>$d['name']]);
  return back()->with('flash','Department saved.'); }
 public function deleteDepartment(Request $r,Department $department){ $this->admin($r);
  if($department->employees()->exists()) return back()->withErrors(['department'=>'Department still has employees.']);
  $department->delete(); return back()->with('flash','Department deleted.'); }

 public function attendance(Request $r){
  $q=Attendance::with('employee.department');
  if(!$r->user()->isAdmin()) $q->where('employee_id',$this->ownId($r)??0);
  if($r->query('date')) $q->where('date',$r->query('date'));
  if($r->query('month')) $q->where('date','like',$r->query('month').'%');
  if($r->user()->isAdmin() && $r->query('employeeId')) $q->where('employee_id',$r->query('employeeId'));
  if($r->query('status')) $q->where('status',$r->query('status'));
  $p=$q->orderByDesc('date')->orderByDesc('id')->paginate(20)->withQueryString();
  return $this->page($r,'attendance',['rows'=>collect($p->items())->map(fn($a)=>$this->attArray($a))->all(),
   'total'=>$p->total(),'pageNum'=>$p->currentPage(),'totalPages'=>$p->lastPage(),
   'employees'=>$r->user()->isAdmin()? $this->employeesList():[],
   'recap'=>$this->attendanceRecap($r->query('month',now()->format('Y-m'))),
   'month'=>$r->query('month',now()->format('Y-m')),
   'filters'=>['date'=>$r->query('date',''),'month'=>$r->query('month',''),'employeeId'=>$r->query('employeeId',''),'status'=>$r->query('status','')]]); }
 private function attendanceRecap(string $month): array {
  return Employee::with('department')->orderBy('name')->get()->map(function($e)use($month){
   $rows=Attendance::where('employee_id',$e->id)->where('date','like',$month.'%')->get();
   return ['employeeId'=>$e->id,'employeeName'=>$e->name,'departmentName'=>$e->department?->name,
    'present'=>$rows->where('status','present')->count(),'late'=>$rows->where('status','late')->count(),
    'leave'=>$rows->where('status','leave')->count(),'permit'=>$rows->where('status','permit')->count(),
    'sick'=>$rows->where('status','sick')->count(),'absent'=>$rows->where('status','absent')->count()]; })->all(); }
 public function checkIn(Request $r){ $own=$this->ownId($r); abort_unless($own,403);
  $today=now()->toDateString();
  if(Attendance::where('employee_id',$own)->where('date',$today)->exists())
   return back()->withErrors(['attendance'=>'You have already checked in today.']);
  $late=now()->format('H:i') > $this->settings()['workStartTime'];
  Attendance::create(['employee_id'=>$own,'date'=>$today,'check_in'=>now()->format('H:i'),
   'status'=>$late?'late':'present','note'=>'']);
  return back()->with('flash','Checked in.'); }
 public function checkOut(Request $r){ $own=$this->ownId($r); abort_unless($own,403);
  $row=Attendance::where('employee_id',$own)->where('date',now()->toDateString())->first();
  if(!$row || !$row->check_in) return back()->withErrors(['attendance'=>'Check in first.']);
  if($row->check_out) return back()->withErrors(['attendance'=>'You have already checked out today.']);
  $row->update(['check_out'=>now()->format('H:i')]);
  return back()->with('flash','Checked out.'); }
 public function saveAttendance(Request $r){ $this->admin($r);
  $d=$r->validate(['id'=>'nullable|integer','employeeId'=>'required|integer|exists:employees,id',
   'date'=>'required|date','checkIn'=>'nullable|string|max:5','checkOut'=>'nullable|string|max:5',
   'status'=>'required|in:present,late,leave,permit,sick,absent','note'=>'nullable|string|max:200']);
  $attrs=['employee_id'=>$d['employeeId'],'date'=>$d['date'],'check_in'=>$d['checkIn']??null,
   'check_out'=>$d['checkOut']??null,'status'=>$d['status'],'note'=>$d['note']??''];
  if(!empty($d['id'])) Attendance::findOrFail($d['id'])->update($attrs);
  else Attendance::updateOrCreate(['employee_id'=>$d['employeeId'],'date'=>$d['date']],$attrs);
  return back()->with('flash','Attendance saved.'); }
 public function deleteAttendance(Request $r,Attendance $attendance){ $this->admin($r);
  $attendance->delete(); return back()->with('flash','Attendance deleted.'); }

 public function leave(Request $r){
  $q=LeaveRequest::with('employee.department');
  if(!$r->user()->isAdmin()) $q->where('employee_id',$this->ownId($r)??0);
  if($r->query('status')) $q->where('status',$r->query('status'));
  $emp=$this->ownId($r)? Employee::find($this->ownId($r)):null;
  $p=$q->latest('id')->paginate(20)->withQueryString();
  return $this->page($r,'leave',['rows'=>collect($p->items())->map(fn($l)=>$this->leaveArray($l))->all(),
   'total'=>$p->total(),'pageNum'=>$p->currentPage(),'totalPages'=>$p->lastPage(),
   'employees'=>$r->user()->isAdmin()? $this->employeesList():[],
   'leaveBalance'=>$emp?->leave_balance,'filters'=>['status'=>$r->query('status','')]]); }
 public function createLeave(Request $r){
  $d=$r->validate(['employeeId'=>'nullable|integer|exists:employees,id','type'=>'required|in:annual,permit,sick',
   'startDate'=>'required|date','endDate'=>'required|date|after_or_equal:startDate','reason'=>'nullable|string|max:200']);
  $empId=$r->user()->isAdmin()? ($d['employeeId']??null) : $this->ownId($r);
  abort_unless($empId,403);
  $days=Carbon::parse($d['startDate'])->diffInDays(Carbon::parse($d['endDate']))+1;
  LeaveRequest::create(['employee_id'=>$empId,'type'=>$d['type'],'start_date'=>$d['startDate'],
   'end_date'=>$d['endDate'],'days'=>$days,'reason'=>$d['reason']??'','status'=>'pending','admin_note'=>'']);
  return back()->with('flash','Leave request submitted.'); }
 public function decideLeave(Request $r,LeaveRequest $leave){ $this->admin($r);
  $d=$r->validate(['decision'=>'required|in:approved,rejected','adminNote'=>'nullable|string|max:200']);
  if($leave->status!=='pending') return back()->withErrors(['leave'=>'This request has already been decided.']);
  if($d['decision']==='approved' && $leave->type==='annual'){
   $emp=$leave->employee;
   if($emp->leave_balance < $leave->days) return back()->withErrors(['leave'=>'Leave balance is not enough.']);
   $emp->decrement('leave_balance',$leave->days); }
  $leave->update(['status'=>$d['decision'],'admin_note'=>$d['adminNote']??'']);
  return back()->with('flash','Leave request '.$d['decision'].'.'); }

 public function overtime(Request $r){
  $q=Overtime::with('employee.department');
  if(!$r->user()->isAdmin()) $q->where('employee_id',$this->ownId($r)??0);
  if($r->query('status')) $q->where('status',$r->query('status'));
  if($r->query('month')) $q->where('date','like',$r->query('month').'%');
  $approvedPay=(clone $q)->where('status','approved')->sum('pay');
  $p=$q->orderByDesc('date')->orderByDesc('id')->paginate(20)->withQueryString();
  return $this->page($r,'overtime',['rows'=>collect($p->items())->map(fn($o)=>$this->otArray($o))->all(),
   'total'=>$p->total(),'pageNum'=>$p->currentPage(),'totalPages'=>$p->lastPage(),'approvedPay'=>(int)$approvedPay,
   'employees'=>$r->user()->isAdmin()? $this->employeesList():[],'rate'=>$this->settings()['overtimeRate'],
   'filters'=>['status'=>$r->query('status',''),'month'=>$r->query('month','')]]); }
 public function saveOvertime(Request $r){
  $d=$r->validate(['id'=>'nullable|integer','employeeId'=>'nullable|integer|exists:employees,id',
   'date'=>'required|date','hours'=>'required|numeric|min:0.5|max:24','note'=>'nullable|string|max:200','status'=>'nullable|in:pending,approved,rejected']);
  $empId=$r->user()->isAdmin()? ($d['employeeId']??null) : $this->ownId($r);
  abort_unless($empId,403);
  $attrs=['employee_id'=>$empId,'date'=>$d['date'],'hours'=>$d['hours'],'note'=>$d['note']??'',
   'pay'=>(int)round($d['hours']*$this->settings()['overtimeRate'])];
  if(!empty($d['id'])){ $o=Overtime::findOrFail($d['id']);
   abort_unless($r->user()->isAdmin() || ($o->employee_id===$empId && $o->status==='pending'),403);
   if($r->user()->isAdmin() && !empty($d['status'])) $attrs['status']=$d['status'];
   $o->update($attrs); }
  else Overtime::create($attrs+['status'=>$r->user()->isAdmin()?($d['status']??'approved'):'pending']);
  return back()->with('flash','Overtime saved.'); }
 public function decideOvertime(Request $r,Overtime $overtime){ $this->admin($r);
  $d=$r->validate(['decision'=>'required|in:approved,rejected']);
  $overtime->update(['status'=>$d['decision']]);
  return back()->with('flash','Overtime '.$d['decision'].'.'); }
 public function deleteOvertime(Request $r,Overtime $overtime){
  abort_unless($r->user()->isAdmin() || ($overtime->employee_id===$this->ownId($r) && $overtime->status==='pending'),403);
  $overtime->delete(); return back()->with('flash','Overtime deleted.'); }

 private function computeItems(PayrollPeriod $p): void {
  $rate=$this->settings()['overtimeRate'];
  foreach(Employee::where('status','active')->get() as $e){
   $ot=Overtime::where('employee_id',$e->id)->where('status','approved')
     ->where('date','like',$p->month.'%')->get();
   $hours=(float)$ot->sum('hours'); $pay=(int)round($hours*$rate);
   $item=PayrollItem::firstOrNew(['payroll_period_id'=>$p->id,'employee_id'=>$e->id]);
   $item->fill(['base_salary'=>$e->base_salary,'allowance'=>$e->allowance,
    'overtime_hours'=>$hours,'overtime_pay'=>$pay]);
   $item->net=$item->base_salary+$item->allowance+$item->overtime_pay-($item->deduction??0);
   $item->save(); } }
 public function payroll(Request $r){
  $own=$r->user()->isAdmin()? null:$this->ownId($r);
  $periods=PayrollPeriod::with('items')->orderByDesc('month')->get();
  if($own!==null) $periods=$periods->filter(fn($p)=>$p->items->contains('employee_id',$own));
  $selId=(int)$r->query('period',0);
  $sel=$periods->firstWhere('id',$selId) ?: $periods->first();
  $items=[]; if($sel){ $sel->load(['items.employee.department']);
   $items=$sel->items->sortBy(fn($i)=>$i->employee?->name)->map(fn($i)=>$this->itemArray($i))->values()->all(); }
  return $this->page($r,'payroll',['periods'=>$periods->map(fn($p)=>$this->periodArray($p,$own))->values()->all(),
   'selected'=>$sel? $this->periodArray($sel,$own):null,'items'=>$items]); }
 public function createPayroll(Request $r){ $this->admin($r);
  $d=$r->validate(['month'=>'required|regex:/^\d{4}-\d{2}$/']);
  if(PayrollPeriod::where('month',$d['month'])->exists())
   return back()->withErrors(['month'=>'Payroll period already exists.']);
  $p=PayrollPeriod::create(['month'=>$d['month'],'status'=>'draft']);
  $this->computeItems($p);
  return redirect('/payroll?period='.$p->id)->with('flash','Payroll calculated.'); }
 public function payrollDetail(Request $r,PayrollPeriod $period){
  $period->load(['items.employee.department']);
  $own=$r->user()->isAdmin()? null:$this->ownId($r);
  $items=$period->items->sortBy(fn($i)=>$i->employee?->name);
  if($own!==null){ $items=$items->where('employee_id',$own); abort_if($items->isEmpty(),403); }
  return $this->page($r,'payrollDetail',['period'=>$this->periodArray($period,$own),
   'items'=>$items->map(fn($i)=>$this->itemArray($i))->values()->all()]); }
 public function recalcPayroll(Request $r,PayrollPeriod $period){ $this->admin($r);
  $this->computeItems($period); return back()->with('flash','Payroll recalculated.'); }
 public function setPayrollStatus(Request $r,PayrollPeriod $period){ $this->admin($r);
  $d=$r->validate(['status'=>'required|in:draft,paid']);
  $period->update(['status'=>$d['status']]); return back()->with('flash','Payroll status updated.'); }
 public function updatePayrollItem(Request $r,PayrollItem $item){ $this->admin($r);
  $d=$r->validate(['deduction'=>'required|integer|min:0']);
  $item->deduction=$d['deduction'];
  $item->net=$item->base_salary+$item->allowance+$item->overtime_pay-$item->deduction;
  $item->save(); return back()->with('flash','Deduction updated.'); }
 public function deletePayroll(Request $r,PayrollPeriod $period){ $this->admin($r);
  $period->delete(); return redirect('/payroll')->with('flash','Payroll period deleted.'); }

 public function payslips(Request $r){ $own=$this->ownId($r); abort_unless($own,403);
  $items=PayrollItem::with(['employee.department','period'])->where('employee_id',$own)
   ->orderByDesc('payroll_period_id')->get()->map(fn($i)=>array_merge($this->itemArray($i),
    ['monthLabel'=>Carbon::createFromFormat('Y-m',$i->period->month)->translatedFormat('F Y'),
     'status'=>$i->period->status]))->all();
  return $this->page($r,'payslips',['items'=>$items]); }
 public function profile(Request $r){ $own=$this->ownId($r); abort_unless($own,403);
  $emp=Employee::with('department')->find($own);
  return $this->page($r,'profile',['profile'=>$emp? $this->empArray($emp):null]); }
 public function reports(Request $r){ $this->admin($r);
  $month=$r->query('month',now()->format('Y-m'));
  $period=PayrollPeriod::with('items.employee.department')->where('month',$month)->first();
  $byDept=[]; if($period){ foreach($period->items as $i){ $name=$i->employee?->department?->name??'No department';
   $byDept[$name]??=['department'=>$name,'employees'=>0,'totalNet'=>0];
   $byDept[$name]['employees']++; $byDept[$name]['totalNet']+=$i->net; } }
  $recap=Employee::with('department')->orderBy('name')->get()->map(function($e)use($month){
   $rows=Attendance::where('employee_id',$e->id)->where('date','like',$month.'%')->get();
   return ['employeeId'=>$e->id,'employeeName'=>$e->name,'departmentName'=>$e->department?->name,
    'present'=>$rows->where('status','present')->count(),'late'=>$rows->where('status','late')->count(),
    'leave'=>$rows->where('status','leave')->count(),'permit'=>$rows->where('status','permit')->count(),
    'sick'=>$rows->where('status','sick')->count(),'absent'=>$rows->where('status','absent')->count()]; })->all();
  return $this->page($r,'reports',['month'=>$month,
   'monthLabel'=>Carbon::createFromFormat('Y-m',$month)->translatedFormat('F Y'),
   'payrollTotal'=>$period? $period->items->sum('net'):0,
   'salaryByDepartment'=>array_values($byDept),
   'salaryByMonth'=>PayrollPeriod::with('items')->orderByDesc('month')->get()->map(fn($p)=>[
     'month'=>$p->month,'monthLabel'=>Carbon::createFromFormat('Y-m',$p->month)->translatedFormat('F Y'),
     'status'=>$p->status,'employees'=>$p->items->count(),'totalNet'=>$p->items->sum('net')])->all(),
   'attendanceRecap'=>$recap]); }

 public function settingsPage(Request $r){
  $data=['users'=>[],'employees'=>[]];
  if($r->user()->isAdmin()){
   $data['users']=User::with('employee')->orderBy('id')->get()->map(fn($u)=>['id'=>$u->id,
    'username'=>$u->username,'role'=>$u->role,'employeeId'=>$u->employee_id,'employeeName'=>$u->employee?->name])->all();
   $data['employees']=Employee::orderBy('name')->get()->map(fn($e)=>['id'=>$e->id,'name'=>$e->name,'nik'=>$e->nik])->all(); }
  $emp=$this->ownId($r)? Employee::with('department')->find($this->ownId($r)):null;
  $data['profile']=$emp? $this->empArray($emp):null;
  return $this->page($r,'settings',$data); }
 public function updateSettings(Request $r){ $this->admin($r);
  $d=$r->validate(['companyName'=>'required|string|max:100','workStartTime'=>'required|string|max:5',
   'overtimeRate'=>'required|integer|min:0','annualLeaveDays'=>'required|integer|min:0|max:365']);
  Setting::put('company_name',$d['companyName']); Setting::put('work_start_time',$d['workStartTime']);
  Setting::put('overtime_rate',$d['overtimeRate']); Setting::put('annual_leave_days',$d['annualLeaveDays']);
  return back()->with('flash','Settings saved.'); }
 public function storeAccount(Request $r){ $this->admin($r);
  $d=$r->validate(['username'=>'required|string|min:3|max:60|unique:users,username',
   'password'=>'required|string|min:4|max:120','role'=>'required|in:admin,employee',
   'employeeId'=>'nullable|integer|exists:employees,id']);
  $emp=!empty($d['employeeId'])? Employee::find($d['employeeId']):null;
  User::create(['name'=>$emp?->name??$d['username'],'username'=>$d['username'],'role'=>$d['role'],
   'employee_id'=>$d['employeeId']??null,'password'=>Hash::make($d['password'])]);
  return back()->with('flash','Account created.'); }
 public function destroyAccount(Request $r,User $user){ $this->admin($r);
  if($user->id===$r->user()->id) return back()->withErrors(['account'=>'You cannot delete your own account.']);
  $user->delete(); return back()->with('flash','Account deleted.'); }
 public function changePassword(Request $r){
  $d=$r->validate(['currentPassword'=>'required|string','newPassword'=>'required|string|min:4|max:120']);
  if(!Hash::check($d['currentPassword'],$r->user()->password))
   return back()->withErrors(['currentPassword'=>'Current password is wrong.']);
  $r->user()->update(['password'=>Hash::make($d['newPassword'])]);
  return back()->with('flash','Password changed.'); }

 public function exportCsv(Request $r,string $kind){ $this->admin($r);
  $rows=[]; $head=[];
  if($kind==='employees'){ $head=['NIK','Name','Department','Position','Join date','Base salary','Allowance','Leave balance','Status'];
   $q=Employee::with('department');
   if($s=$r->query('search')) $q->where(fn($w)=>$w->where('name','like',"%$s%")->orWhere('nik','like',"%$s%"));
   if($r->query('departmentId')) $q->where('department_id',$r->query('departmentId'));
   if($r->query('status')) $q->where('status',$r->query('status'));
   foreach($q->orderBy('name')->get() as $e) $rows[]=[$e->nik,$e->name,$e->department?->name,$e->position,
    $e->join_date?->format('Y-m-d'),$e->base_salary,$e->allowance,$e->leave_balance,$e->status]; }
  elseif($kind==='attendance'){ $head=['Date','Employee','Department','Check in','Check out','Status','Note'];
   $q=Attendance::with('employee.department');
   if($r->query('date')) $q->where('date',$r->query('date'));
   if($r->query('month')) $q->where('date','like',$r->query('month').'%');
   if($r->query('employeeId')) $q->where('employee_id',$r->query('employeeId'));
   if($r->query('status')) $q->where('status',$r->query('status'));
   foreach($q->orderBy('date')->get() as $a) $rows[]=[$a->date->format('Y-m-d'),$a->employee?->name,
    $a->employee?->department?->name,$a->check_in,$a->check_out,$a->status,$a->note]; }
  elseif($kind==='leave'){ $head=['Employee','Department','Type','Start','End','Days','Reason','Status','Admin note'];
   $q=LeaveRequest::with('employee.department');
   if($r->query('status')) $q->where('status',$r->query('status'));
   foreach($q->latest('id')->get() as $l) $rows[]=[$l->employee?->name,$l->employee?->department?->name,$l->type,
    $l->start_date->format('Y-m-d'),$l->end_date->format('Y-m-d'),$l->days,$l->reason,$l->status,$l->admin_note]; }
  elseif($kind==='overtime'){ $head=['Date','Employee','Department','Hours','Pay','Note','Status'];
   $q=Overtime::with('employee.department');
   if($r->query('status')) $q->where('status',$r->query('status'));
   if($r->query('month')) $q->where('date','like',$r->query('month').'%');
   foreach($q->orderBy('date')->get() as $o) $rows[]=[$o->date->format('Y-m-d'),$o->employee?->name,
    $o->employee?->department?->name,(float)$o->hours,$o->pay,$o->note,$o->status]; }
  elseif($kind==='payroll'){ $head=['Month','NIK','Employee','Department','Position','Base salary','Allowance','Overtime hours','Overtime pay','Deduction','Net pay','Status'];
   $q=PayrollItem::with(['employee.department','period']);
   if($r->query('periodId')) $q->where('payroll_period_id',$r->query('periodId'));
   foreach($q->get() as $i) $rows[]=[$i->period->month,$i->employee?->nik,$i->employee?->name,
    $i->employee?->department?->name,$i->employee?->position,$i->base_salary,$i->allowance,
    (float)$i->overtime_hours,$i->overtime_pay,$i->deduction,$i->net,$i->period->status]; }
  elseif($kind==='report-salary'){ $head=['Department','Employees','Total net pay'];
   $month=$r->query('month',now()->format('Y-m'));
   $period=PayrollPeriod::with('items.employee.department')->where('month',$month)->first();
   $by=[]; if($period) foreach($period->items as $i){ $n=$i->employee?->department?->name??'No department';
    $by[$n]??=[$n,0,0]; $by[$n][1]++; $by[$n][2]+=$i->net; }
   $rows=array_values($by); }
  elseif($kind==='report-attendance'){ $head=['Employee','Department','Present','Late','Leave','Permit','Sick','Absent'];
   $month=$r->query('month',now()->format('Y-m'));
   foreach(Employee::with('department')->orderBy('name')->get() as $e){
    $rs=Attendance::where('employee_id',$e->id)->where('date','like',$month.'%')->get();
    $rows[]=[$e->name,$e->department?->name,$rs->where('status','present')->count(),$rs->where('status','late')->count(),
     $rs->where('status','leave')->count(),$rs->where('status','permit')->count(),$rs->where('status','sick')->count(),
     $rs->where('status','absent')->count()]; } }
  else abort(404);
  return response()->streamDownload(function()use($head,$rows){
   $out=fopen('php://output','w'); fputcsv($out,$head);
   foreach($rows as $row) fputcsv($out,$row); fclose($out);
  },'staffia-'.$kind.'.csv',['Content-Type'=>'text/csv']); }
}
