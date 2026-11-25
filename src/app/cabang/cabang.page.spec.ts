import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CabangPage } from './cabang.page';

describe('CabangPage', () => {
  let component: CabangPage;
  let fixture: ComponentFixture<CabangPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(CabangPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
