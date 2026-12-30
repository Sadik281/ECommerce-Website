ALTER TABLE products
  ADD COLUMN model_url VARCHAR(255) NULL;

UPDATE products
SET model_url = CASE category
  WHEN 'Monitors' THEN 'assets/models/monitors.glb'
  WHEN 'Keyboards' THEN 'assets/models/keyboards.glb'
  WHEN 'Mice' THEN 'assets/models/mice.glb'
  WHEN 'Desk Mats' THEN 'assets/models/desk-mat.glb'
  WHEN 'Desk Lamps' THEN 'assets/models/desk-lamp.glb'
  WHEN 'Headphones' THEN 'assets/models/headphones.glb'
  WHEN 'Speakers' THEN 'assets/models/speakers.glb'
  WHEN 'Organizers' THEN 'assets/models/organizers.glb'
  WHEN 'Decorations' THEN 'assets/models/decorations.glb'
  WHEN 'Studio audio' THEN 'assets/models/headphones.glb'
  WHEN 'Task lighting' THEN 'assets/models/desk-lamp.glb'
  WHEN 'USB-C docks' THEN 'assets/models/organizers.glb'
  WHEN 'Desk mats' THEN 'assets/models/desk-mat.glb'
  ELSE 'assets/models/decorations.glb'
END;
