import { expect, test, type Locator, type Page } from "@playwright/test";

async function dragElementTo(page: Page, source: Locator, target: Locator) {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Could not compute bounding boxes for drag-and-drop");
  }

  const startX = sourceBox.x + sourceBox.width / 2;
  const startY = sourceBox.y + sourceBox.height / 2;
  const endX = targetBox.x + targetBox.width / 2;
  const endY = targetBox.y + targetBox.height / 2;

  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 10, startY + 2, { steps: 5 });
  await page.mouse.move(endX, endY, { steps: 16 });
  await page.mouse.up();
}

test.describe("Kanban Board MVP", () => {
  test("renders five fixed columns, dummy cards, no console errors, and no emojis", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Kanban Board" })).toBeVisible();
    await expect(page.getByText("5 columns")).toBeVisible();
    await expect(page.getByTestId("total-card-count")).toHaveText("10 cards");

    const columnIds = [
      "col-backlog",
      "col-todo",
      "col-progress",
      "col-review",
      "col-done",
    ];
    for (const id of columnIds) {
      await expect(page.getByTestId(`kanban-column-${id}`)).toBeInViewport();
    }

    const bodyText = await page.locator("body").innerText();
    expect(/\p{Extended_Pictographic}/u.test(bodyText)).toBe(false);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("renames a column inline via Enter and blur, cancels on Escape, and ignores blank input", async ({
    page,
  }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Rename column Backlog" }).click();
    const input = page.getByLabel("Column name");
    await input.fill("Triage Queue");
    await input.press("Enter");

    await expect(
      page.getByRole("button", { name: "Rename column Triage Queue" })
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add card to Triage Queue" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Rename column Triage Queue" }).click();
    const editInput = page.getByLabel("Column name");
    await editInput.fill("Should Revert");
    await editInput.press("Escape");

    await expect(
      page.getByRole("button", { name: "Rename column Triage Queue" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Rename column Triage Queue" }).click();
    const blankInput = page.getByLabel("Column name");
    await blankInput.fill("   ");
    await blankInput.press("Enter");

    await expect(
      page.getByRole("button", { name: "Rename column Triage Queue" })
    ).toBeVisible();

    await page.getByRole("button", { name: "Rename column To Do" }).click();
    const blurInput = page.getByLabel("Column name");
    await blurInput.fill("Ready");
    await blurInput.blur();

    await expect(
      page.getByRole("button", { name: "Rename column Ready" })
    ).toBeVisible();
  });

  test("adds a card with title and details, supports cancel, and deletes cards cleanly", async ({
    page,
  }) => {
    await page.goto("/");

    const reviewCol = page.getByTestId("kanban-column-col-review");
    await reviewCol.getByRole("button", { name: "Add card to In Review" }).click();
    await reviewCol.getByLabel("Card title").fill("Draft title");
    await reviewCol.getByRole("button", { name: "Cancel" }).click();
    await expect(reviewCol.getByText("Draft title")).not.toBeVisible();

    await reviewCol.getByRole("button", { name: "Add card to In Review" }).click();
    const saveBtn = reviewCol.getByRole("button", { name: "Save card" });
    await expect(saveBtn).toBeDisabled();

    await reviewCol.getByLabel("Card title").fill("Ship Playwright coverage");
    await reviewCol
      .getByLabel("Card details")
      .fill("Cover cross-column drag and inline rename flows.");
    await expect(saveBtn).toBeEnabled();
    await saveBtn.click();

    await expect(reviewCol.getByText("Ship Playwright coverage")).toBeVisible();
    await expect(
      reviewCol.getByText("Cover cross-column drag and inline rename flows.")
    ).toBeVisible();
    await expect(page.getByTestId("column-count-col-review")).toHaveText("2");
    await expect(page.getByTestId("total-card-count")).toHaveText("11 cards");

    await reviewCol
      .getByRole("button", { name: "Delete card Ship Playwright coverage" })
      .click();
    await reviewCol
      .getByRole("button", { name: "Delete card Verify Playwright drag suite" })
      .click();

    await expect(page.getByTestId("column-count-col-review")).toHaveText("0");
    await expect(reviewCol.getByText("Drop a card here")).toBeVisible();
    await expect(page.getByTestId("total-card-count")).toHaveText("9 cards");
  });

  test("drags a card across columns and into an empty column", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // Empty In Review first to also test dropping onto an empty column
    const reviewCol = page.getByTestId("kanban-column-col-review");
    await reviewCol
      .getByRole("button", { name: "Delete card Verify Playwright drag suite" })
      .click();
    await expect(page.getByTestId("column-count-col-review")).toHaveText("0");

    const sourceCard = page.getByTestId("kanban-card-card-1");
    const targetDropzone = page.getByTestId("column-dropzone-col-review");

    await dragElementTo(page, sourceCard, targetDropzone);

    await expect(page.getByTestId("column-count-col-backlog")).toHaveText("2");
    await expect(page.getByTestId("column-count-col-review")).toHaveText("1");
    await expect(
      reviewCol.getByText("Audit mobile touch targets")
    ).toBeVisible();
  });

  test("reorders cards within the same column via drag-and-drop", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const backlogCol = page.getByTestId("kanban-column-col-backlog");
    const firstCard = page.getByTestId("kanban-card-card-1");
    const lastCard = page.getByTestId("kanban-card-card-3");

    await dragElementTo(page, firstCard, lastCard);

    const cardTitles = await backlogCol.locator("article h3").allInnerTexts();
    expect(cardTitles).toEqual([
      "Benchmark client bundle",
      "Document keyboard controls",
      "Audit mobile touch targets",
    ]);
  });

  test("drags a card onto a populated column and updates counts", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const sourceCard = page.getByTestId("kanban-card-card-2");
    const targetCard = page.getByTestId("kanban-card-card-4");
    const todoCol = page.getByTestId("kanban-column-col-todo");

    await dragElementTo(page, sourceCard, targetCard);

    await expect(page.getByTestId("column-count-col-backlog")).toHaveText("2");
    await expect(page.getByTestId("column-count-col-todo")).toHaveText("3");
    await expect(todoCol.getByText("Benchmark client bundle")).toBeVisible();
  });
});
