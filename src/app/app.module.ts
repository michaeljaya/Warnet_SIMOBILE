import { NgModule, isDevMode } from '@angular/core'; // tambah isDevMode untuk PWA
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';
import { HttpClientModule } from '@angular/common/http'; // wajib untuk request REST API 
import { FormsModule } from '@angular/forms'; // mendukung ngModel di level app 
import { ServiceWorkerModule } from '@angular/service-worker'; // Service Worker PWA 

import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    HttpClientModule, // daftarkan HttpClientModule
    FormsModule,      // daftarkan FormsModule
    IonicModule.forRoot(),
    AppRoutingModule,
    // registrasi service worker untuk produksi PWA
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    })
  ],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
  ],
  bootstrap: [AppComponent],
})
export class AppModule { }
