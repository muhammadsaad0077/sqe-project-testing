import { Builder, By, until } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const BASE_URL = 'http://localhost:5173';

const driver = await new Builder()
  .forBrowser('chrome')
  .setChromeOptions(new chrome.Options())
  .build();

await fs.promises.mkdir('./selenium/screenshots', { recursive: true });
let passed = 0;
let failed = 0;
async function screenshot(name) {
  const image = await driver.takeScreenshot();
  await fs.promises.writeFile(
    `./selenium/screenshots/${name}.png`,
    image,
    'base64'
  );
}

function futureDate(days, hour) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);

  const pad = n => String(n).padStart(2, '0');

  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function setDate(id, value) {
  await driver.executeScript(`
    const element = document.getElementById(arguments[0]);
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype, 'value'
    ).set;

    setter.call(element, arguments[1]);
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  `, id, value);
}

async function login() {
  await driver.get(`${BASE_URL}/login`);

  await driver.wait(
    until.elementLocated(By.id('email')),
    10000
  );

  await driver.findElement(By.id('email'))
    .sendKeys(process.env.ADMIN_EMAIL);

  await driver.findElement(By.id('password'))
    .sendKeys(process.env.ADMIN_PASSWORD);

  await driver.findElement(
  By.css('[data-testid="login-submit"]')
).click();

  await driver.wait(
    until.urlContains('/admin'),
    10000
  );

  console.log('Admin login successful.');
}

async function openExamForm() {
  await driver.get(`${BASE_URL}/admin/exams/new`);

  await driver.wait(
    until.elementLocated(By.id('title')),
    10000
  );
}

async function fillValidExamDetails(title) {
  await driver.findElement(By.id('title')).sendKeys(title);
  await driver.findElement(By.id('category')).sendKeys('Software Engineering');
  await driver.findElement(By.id('duration')).sendKeys('60');
  await driver.findElement(By.id('totalMarks')).sendKeys('100');
  await driver.findElement(By.id('passingMarks')).sendKeys('40');

  await setDate('startTime', futureDate(2, 10));
  await setDate('endTime', futureDate(2, 12));
}

async function runTest(testId, testFunction) {
  try {
    await testFunction();
    passed++;
    console.log(`${testId}: PASS`);
  } catch (error) {
    failed++;
    console.log(`${testId}: FAIL - ${error.message}`);

    try {
      await screenshot(`${testId}_failure`);
    } catch (e) {
      console.log('Failure screenshot could not be saved.');
    }
  }
}

// Test execution starts here

try {
  await login();

  // EP-01: Valid Examination Creation
  await runTest('EP-01', async () => {
    await openExamForm();

    const title = `Selenium OOP Final ${Date.now()}`;

    await fillValidExamDetails(title);

    await driver.findElement(By.css('[data-testid="exam-submit"]')).click();

    await driver.wait(
      until.urlContains('/admin/exams'),
      10000
    );

    await driver.wait(
      until.elementLocated(By.css('[data-testid="exam-table"]')),
      10000
    );

    const pageText = await driver.findElement(
      By.css('[data-testid="exam-table"]')
    ).getText();

    assert.ok(
      pageText.includes(title),
      'Created examination was not found in the examination list.'
    );

    await screenshot('EP-01_success');
  });

  // EP-02: Empty Examination Title
  await runTest('EP-02', async () => {
    await openExamForm();

    await driver.findElement(By.id('category'))
      .sendKeys('Software Engineering');

    await driver.findElement(By.id('duration')).sendKeys('60');
    await driver.findElement(By.id('totalMarks')).sendKeys('100');
    await driver.findElement(By.id('passingMarks')).sendKeys('40');

    await setDate('startTime', futureDate(2, 10));
    await setDate('endTime', futureDate(2, 12));

    await driver.findElement(By.css('[data-testid="exam-submit"]')).click();

    const error = await driver.wait(
      until.elementLocated(By.css('[data-testid="error-title"]')),
      5000
    );

    assert.equal(
      await error.getText(),
      'Examination title is required'
    );

    await screenshot('EP-02_validation_error');
  });

  // EP-03: Negative Examination Duration
  await runTest('EP-03', async () => {
    await openExamForm();

    await driver.findElement(By.id('title'))
      .sendKeys('Invalid Duration Test');

    await driver.findElement(By.id('category'))
      .sendKeys('Software Engineering');

    await driver.findElement(By.id('duration'))
      .sendKeys('-10');

    await driver.findElement(By.id('totalMarks'))
      .sendKeys('100');

    await driver.findElement(By.id('passingMarks'))
      .sendKeys('40');

    await setDate('startTime', futureDate(2, 10));
    await setDate('endTime', futureDate(2, 12));

    await driver.findElement(By.css('[data-testid="exam-submit"]')).click();

    const error = await driver.wait(
      until.elementLocated(By.css('[data-testid="error-duration"]')),
      5000
    );

    assert.equal(
      await error.getText(),
      'Duration must be a positive whole number'
    );

    await screenshot('EP-03_validation_error');
  });

} finally {
    console.log('\n===== TEST SUMMARY =====');
    console.log(`Total: ${passed + failed}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Pass Percentage: ${(passed / (passed + failed)) * 100}%`);
    await driver.quit();
}