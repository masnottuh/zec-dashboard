// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';
import React from 'react';

Object.defineProperty(window, 'matchMedia', {
	writable: true,
	value: jest.fn().mockImplementation((query) => ({
		matches: false,
		media: query,
		onchange: null,
		addListener: jest.fn(),
		removeListener: jest.fn(),
		addEventListener: jest.fn(),
		removeEventListener: jest.fn(),
		dispatchEvent: jest.fn(),
	})),
});

const createChartMock = (testId: string) => (props: any) =>
	React.createElement('div', {
		'data-testid': testId,
		'data-label-count': props?.data?.labels?.length ?? 0,
		'data-dataset-count': props?.data?.datasets?.length ?? 0,
	});

jest.mock('react-chartjs-2', () => ({
	Line: createChartMock('chart-line'),
	Bar: createChartMock('chart-bar'),
	Doughnut: createChartMock('chart-doughnut'),
	Pie: createChartMock('chart-pie'),
}));

jest.mock('chart.js', () => ({
	Chart: { register: jest.fn() },
	CategoryScale: {},
	LinearScale: {},
	PointElement: {},
	LineElement: {},
	BarElement: {},
	ArcElement: {},
	Title: {},
	Tooltip: {},
	Legend: {},
	Filler: {},
}));
