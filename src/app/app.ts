import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SiteHeaderComponent } from './shared/components/site-header/site-header.component';
import { RonnyWidgetComponent } from './shared/components/ronny-widget/ronny-widget.component'

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SiteHeaderComponent, RonnyWidgetComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}