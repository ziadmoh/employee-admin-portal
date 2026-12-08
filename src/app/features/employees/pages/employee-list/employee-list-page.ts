import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * Minimal Manage Employees page shell for Phase 2 (Figure 2 header only).
 */
@Component({
  selector: 'app-employee-list-page',
  imports: [TranslatePipe],
  templateUrl: './employee-list-page.html',
  styleUrl: './employee-list-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmployeeListPage {}
