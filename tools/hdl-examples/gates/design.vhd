-- Two basic gates side by side
library ieee;
use ieee.std_logic_1164.all;

entity gates is
  port (
    a, b  : in  std_logic;
    y_and : out std_logic;
    y_or  : out std_logic
  );
end entity gates;

architecture rtl of gates is
begin
  y_and <= a and b;
  y_or  <= a or b;
end architecture rtl;
