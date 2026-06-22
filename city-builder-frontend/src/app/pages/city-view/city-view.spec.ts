import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CityView } from './city-view';

describe('CityView', () => {
  let component: CityView;
  let fixture: ComponentFixture<CityView>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CityView]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CityView);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
