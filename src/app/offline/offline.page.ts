import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Dexieservice } from '../services/dexie';

@Component({
  selector: 'app-offline',
  templateUrl: './offline.page.html',
  styleUrls: ['./offline.page.scss'],
  standalone: false,
})
export class OfflinePage implements OnInit {
  isOnline: boolean = navigator.onLine;
  cachedProductCount: number = 0;

  constructor(
    private router: Router,
    private dexieService: Dexieservice,
    private cdr: ChangeDetectorRef
  ) { }

  async ngOnInit() {
    await this.cekStatus();
  }

  async ionViewWillEnter() {
    await this.cekStatus();
  }

  async cekStatus() {
    this.isOnline = navigator.onLine;
    const cached = await this.dexieService.ambilCacheProduk();
    this.cachedProductCount = cached.length;
    this.cdr.detectChanges();
  }

  bukaProdukCache() {
    this.router.navigate(['/produk']);
  }

  muatUlang() {
    window.location.reload();
  }
}