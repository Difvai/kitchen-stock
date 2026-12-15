ALTER TABLE "Dish" ADD COLUMN "illustrationKey" TEXT;

-- Assign icons to recipes from earlier demo databases, independent of their IDs.
UPDATE "Dish" SET "illustrationKey" = CASE "name"
  WHEN 'Салат' THEN 'salad'
  WHEN 'Шаурма с курицей' THEN 'shawarma'
  WHEN 'Борщ' THEN 'borscht'
  WHEN 'Паста с курицей' THEN 'pasta'
  WHEN 'Карбонара' THEN 'carbonara'
  WHEN 'Болоньезе' THEN 'bolognese'
  WHEN 'Плов с говядиной' THEN 'pilaf'
  WHEN 'Блины со сметаной' THEN 'pancakes'
  WHEN 'Бургер с говядиной' THEN 'burger'
  WHEN 'Курица в духовке' THEN 'ovenChicken'
  WHEN 'Пшеничная каша на молоке' THEN 'wheatPorridge'
  WHEN 'Лосось с картофелем' THEN 'salmon'
  WHEN 'Омлет с сыром' THEN 'omelette'
  WHEN 'Салат из капусты' THEN 'cabbage'
  WHEN 'Грибной крем-суп' THEN 'mushroom'
END;
